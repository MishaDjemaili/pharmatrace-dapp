"use client";

import React, { FormEvent, useEffect, useMemo, useState } from "react";
import {
  AuditResponse,
  getAudit,
  getHealth,
  getProduct,
  getTracking,
  HealthResponse,
  ProductResponse,
  TrackingResponse,
} from "../lib/api";
import {
  connectWallet,
  deliverToRetailerWithWallet,
  formatWalletError,
  getCurrentChainId,
  markAsManufacturedWithWallet,
  markAsSoldWithWallet,
  registerProductWithWallet,
  shipToDistributorWithWallet,
  TransactionSummary,
} from "../lib/web3";
import { CHAIN_ID, CONTRACT_ADDRESS } from "../lib/contracts";
import { productCatalog } from "../lib/productCatalog";

type StatusTone =
  | "registered"
  | "manufactured"
  | "in_transit"
  | "delivered_to_retailer"
  | "sold"
  | "recalled"
  | "unknown";

function getStatusTone(status: string): StatusTone {
  const normalized = status.toLowerCase();
  if (normalized === "registered") return "registered";
  if (normalized === "manufactured") return "manufactured";
  if (normalized === "in_transit") return "in_transit";
  if (normalized === "delivered_to_retailer") return "delivered_to_retailer";
  if (normalized === "sold") return "sold";
  if (normalized === "recalled") return "recalled";
  return "unknown";
}

function shortenAddress(address: string, start = 6, end = 4): string {
  if (!address) return "";
  if (address.length <= start + end) return address;
  return `${address.slice(0, start)}...${address.slice(-end)}`;
}

function shortenHash(hash: string, start = 10, end = 8): string {
  if (!hash) return "";
  if (hash.length <= start + end) return hash;
  return `${hash.slice(0, start)}...${hash.slice(-end)}`;
}

function formatStageLabel(stage: string): string {
  return stage.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function HomePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [product, setProduct] = useState<ProductResponse | null>(null);
  const [tracking, setTracking] = useState<TrackingResponse | null>(null);
  const [audit, setAudit] = useState<AuditResponse | null>(null);

  const [walletAddress, setWalletAddress] = useState("");
  const [currentChainId, setCurrentChainId] = useState<number | null>(null);

  const [productIdInput, setProductIdInput] = useState("1");

  const [selectedPresetId, setSelectedPresetId] = useState(
    String(productCatalog[0].id)
  );
  const [registerId, setRegisterId] = useState(String(productCatalog[0].id));
  const [registerBatchName, setRegisterBatchName] = useState(
    productCatalog[0].batchName
  );
  const [registerMetadataHash, setRegisterMetadataHash] = useState(
    productCatalog[0].metadataHash
  );

  const [distributorAddress, setDistributorAddress] = useState("");
  const [retailerAddress, setRetailerAddress] = useState("");

  const [lastTransaction, setLastTransaction] =
    useState<TransactionSummary | null>(null);

  const [initialLoading, setInitialLoading] = useState(true);
  const [productLoading, setProductLoading] = useState(false);
  const [writeLoading, setWriteLoading] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const productTone = useMemo<StatusTone>(() => {
    return product ? getStatusTone(product.status) : "unknown";
  }, [product]);

  useEffect(() => {
    async function bootstrap(): Promise<void> {
      try {
        setInitialLoading(true);

        const [healthData, chainId] = await Promise.all([
          getHealth(),
          getCurrentChainId().catch(() => null),
        ]);

        setHealth(healthData);
        setCurrentChainId(chainId);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load backend health status."
        );
      } finally {
        setInitialLoading(false);
      }
    }

    void bootstrap();
  }, []);

  useEffect(() => {
    const selected = productCatalog.find(
      (item) => String(item.id) === selectedPresetId
    );

    if (!selected) return;

    setRegisterId(String(selected.id));
    setRegisterBatchName(selected.batchName);
    setRegisterMetadataHash(selected.metadataHash);
  }, [selectedPresetId]);

  async function refreshProductData(productId: number): Promise<void> {
    const [productData, trackingData, auditData, healthData, chainId] =
      await Promise.all([
        getProduct(productId),
        getTracking(productId),
        getAudit(productId),
        getHealth(),
        getCurrentChainId().catch(() => null),
      ]);

    setProduct(productData);
    setTracking(trackingData);
    setAudit(auditData);
    setHealth(healthData);
    setCurrentChainId(chainId);
  }

  async function handleConnectWallet(): Promise<void> {
    try {
      setError("");
      setSuccessMessage("");

      const address = await connectWallet();
      const chainId = await getCurrentChainId().catch(() => null);

      setWalletAddress(address);
      setCurrentChainId(chainId);
      setSuccessMessage("MetaMask connected successfully.");
    } catch (err) {
      setError(formatWalletError(err));
    }
  }

  async function handleSearchProduct(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();

    const productId = Number(productIdInput);

    if (!Number.isInteger(productId) || productId <= 0) {
      setError("Please enter a valid positive product ID.");
      setSuccessMessage("");
      return;
    }

    try {
      setProductLoading(true);
      setError("");
      setSuccessMessage("");

      await refreshProductData(productId);
      setSuccessMessage(`Product ${productId} loaded successfully.`);
    } catch (err) {
      setProduct(null);
      setTracking(null);
      setAudit(null);
      setError(
        err instanceof Error ? err.message : "Failed to fetch product data."
      );
    } finally {
      setProductLoading(false);
    }
  }

  async function handleRegisterProduct(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();

    const productId = Number(registerId);

    if (!walletAddress) {
      setError("Please connect MetaMask before sending transactions.");
      return;
    }

    if (!Number.isInteger(productId) || productId <= 0) {
      setError("Please enter a valid positive product ID for registration.");
      return;
    }

    if (!registerBatchName.trim()) {
      setError("Batch name is required.");
      return;
    }

    try {
      setWriteLoading(true);
      setError("");
      setSuccessMessage("");

      const summary = await registerProductWithWallet(
        productId,
        registerBatchName.trim(),
        registerMetadataHash.trim()
      );

      setLastTransaction(summary);
      setSuccessMessage(
        `Product ${productId} registered successfully. Tx: ${shortenHash(
          summary.txHash
        )}`
      );
      setProductIdInput(String(productId));
      await refreshProductData(productId);
    } catch (err) {
      setError(formatWalletError(err));
    } finally {
      setWriteLoading(false);
    }
  }

  async function handleMarkManufactured(): Promise<void> {
    const productId = Number(productIdInput);

    if (!walletAddress) {
      setError("Please connect MetaMask before sending transactions.");
      return;
    }

    if (!Number.isInteger(productId) || productId <= 0) {
      setError("Please load a valid product before updating its state.");
      return;
    }

    try {
      setWriteLoading(true);
      setError("");
      setSuccessMessage("");

      const summary = await markAsManufacturedWithWallet(productId);

      setLastTransaction(summary);
      setSuccessMessage(
        `Product ${productId} marked as manufactured. Tx: ${shortenHash(
          summary.txHash
        )}`
      );
      await refreshProductData(productId);
    } catch (err) {
      setError(formatWalletError(err));
    } finally {
      setWriteLoading(false);
    }
  }

  async function handleShipToDistributor(): Promise<void> {
    const productId = Number(productIdInput);

    if (!walletAddress) {
      setError("Please connect MetaMask before sending transactions.");
      return;
    }

    if (!Number.isInteger(productId) || productId <= 0) {
      setError("Please load a valid product before shipping it.");
      return;
    }

    if (!distributorAddress.trim()) {
      setError("Please enter a distributor address.");
      return;
    }

    try {
      setWriteLoading(true);
      setError("");
      setSuccessMessage("");

      const summary = await shipToDistributorWithWallet(
        productId,
        distributorAddress.trim()
      );

      setLastTransaction(summary);
      setSuccessMessage(
        `Product ${productId} shipped to distributor. Tx: ${shortenHash(
          summary.txHash
        )}`
      );
      await refreshProductData(productId);
    } catch (err) {
      setError(formatWalletError(err));
    } finally {
      setWriteLoading(false);
    }
  }

  async function handleDeliverToRetailer(): Promise<void> {
    const productId = Number(productIdInput);

    if (!walletAddress) {
      setError("Please connect MetaMask before sending transactions.");
      return;
    }

    if (!Number.isInteger(productId) || productId <= 0) {
      setError("Please load a valid product before delivering it.");
      return;
    }

    if (!retailerAddress.trim()) {
      setError("Please enter a retailer address.");
      return;
    }

    try {
      setWriteLoading(true);
      setError("");
      setSuccessMessage("");

      const summary = await deliverToRetailerWithWallet(
        productId,
        retailerAddress.trim()
      );

      setLastTransaction(summary);
      setSuccessMessage(
        `Product ${productId} delivered to retailer. Tx: ${shortenHash(
          summary.txHash
        )}`
      );
      await refreshProductData(productId);
    } catch (err) {
      setError(formatWalletError(err));
    } finally {
      setWriteLoading(false);
    }
  }

  async function handleMarkSold(): Promise<void> {
    const productId = Number(productIdInput);

    if (!walletAddress) {
      setError("Please connect MetaMask before sending transactions.");
      return;
    }

    if (!Number.isInteger(productId) || productId <= 0) {
      setError("Please load a valid product before marking it as sold.");
      return;
    }

    try {
      setWriteLoading(true);
      setError("");
      setSuccessMessage("");

      const summary = await markAsSoldWithWallet(productId);

      setLastTransaction(summary);
      setSuccessMessage(
        `Product ${productId} marked as sold. Tx: ${shortenHash(
          summary.txHash
        )}`
      );
      await refreshProductData(productId);
    } catch (err) {
      setError(formatWalletError(err));
    } finally {
      setWriteLoading(false);
    }
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.hero}>
          <div style={styles.heroText}>
            <p style={styles.eyebrow}>Hybrid DApp · Sepolia · FastAPI</p>
            <h1 style={styles.title}>PharmaTrace DApp Dashboard</h1>
            <p style={styles.subtitle}>
              Frontend connected to the FastAPI backend and deployed smart
              contract on Sepolia.
            </p>
          </div>

          <div style={styles.heroActions}>
            <button style={styles.primaryButton} onClick={handleConnectWallet}>
              {walletAddress ? "Wallet Connected" : "Connect MetaMask"}
            </button>

            <div style={styles.walletPill}>
              {walletAddress
                ? `Wallet: ${shortenAddress(walletAddress, 8, 6)}`
                : "Wallet not connected"}
            </div>
          </div>
        </header>

        {(error || successMessage) && (
          <section style={styles.feedbackWrap}>
            {error && (
              <div style={{ ...styles.alert, ...styles.alertError }}>
                <strong>Error:</strong> {error}
              </div>
            )}

            {successMessage && (
              <div style={{ ...styles.alert, ...styles.alertSuccess }}>
                <strong>Success:</strong> {successMessage}
              </div>
            )}
          </section>
        )}

        <section style={styles.gridTwo}>
          <div style={styles.card}>
            <div style={styles.cardHeader}>
              <h2 style={styles.cardTitle}>System Status</h2>
              <span
                style={{
                  ...styles.inlineBadge,
                  ...(health?.network.connected
                    ? styles.badgeSuccess
                    : styles.badgeMuted),
                }}
              >
                {health?.network.connected ? "Online" : "Offline"}
              </span>
            </div>

            {initialLoading ? (
              <div style={styles.loaderBox}>
                <div style={styles.spinner} />
                <p style={styles.loaderText}>Loading backend health...</p>
              </div>
            ) : health ? (
              <div style={styles.infoGrid}>
                <InfoRow label="Status" value={health.status} />
                <InfoRow label="Service" value={health.service} />
                <InfoRow label="Environment" value={health.environment} />
                <InfoRow label="Version" value={health.version} />
                <InfoRow
                  label="RPC Connected"
                  value={String(health.network.connected)}
                />
                <InfoRow
                  label="Chain ID"
                  value={String(health.network.actual_chain_id)}
                />
                <InfoRow
                  label="Contract Loaded"
                  value={String(health.network.contract_loaded)}
                />
                <InfoRow
                  label="Contract"
                  value={health.network.contract_address}
                  mono
                />
              </div>
            ) : (
              <p style={styles.mutedText}>No health data available.</p>
            )}
          </div>

          <div style={styles.card}>
            <div style={styles.cardHeader}>
              <h2 style={styles.cardTitle}>Frontend Web3 Info</h2>
              <span style={{ ...styles.inlineBadge, ...styles.badgeInfo }}>
                Sepolia
              </span>
            </div>

            <div style={styles.infoGrid}>
              <InfoRow label="Expected Chain" value={String(CHAIN_ID)} />
              <InfoRow
                label="Detected Chain"
                value={currentChainId !== null ? String(currentChainId) : "Not detected"}
              />
              <InfoRow label="Contract" value={CONTRACT_ADDRESS} mono />
              <InfoRow
                label="Wallet"
                value={walletAddress || "Not connected"}
                mono={Boolean(walletAddress)}
              />
            </div>
          </div>
        </section>

        <section style={styles.gridTwo}>
          <section style={styles.card}>
            <div style={styles.cardHeader}>
              <h2 style={styles.cardTitle}>Search Product</h2>
              {productLoading && (
                <div style={styles.inlineLoader}>
                  <div style={{ ...styles.spinner, width: 16, height: 16 }} />
                  <span style={styles.mutedText}>Loading...</span>
                </div>
              )}
            </div>

            <form onSubmit={handleSearchProduct} style={styles.form}>
              <input
                type="number"
                min="1"
                value={productIdInput}
                onChange={(event) => setProductIdInput(event.target.value)}
                placeholder="Enter product ID"
                style={styles.input}
              />
              <button
                type="submit"
                style={styles.primaryButton}
                disabled={productLoading}
              >
                {productLoading ? "Loading..." : "Load Product"}
              </button>
            </form>
          </section>

          <section style={styles.card}>
            <div style={styles.cardHeader}>
              <h2 style={styles.cardTitle}>Write Actions</h2>
              {writeLoading && (
                <div style={styles.inlineLoader}>
                  <div style={{ ...styles.spinner, width: 16, height: 16 }} />
                  <span style={styles.mutedText}>Sending transaction...</span>
                </div>
              )}
            </div>

            <div style={styles.writeActionsBox}>
              <button
                style={styles.secondaryButton}
                onClick={handleMarkManufactured}
                disabled={writeLoading}
              >
                Mark Loaded Product as Manufactured
              </button>

              <input
                type="text"
                value={distributorAddress}
                onChange={(event) => setDistributorAddress(event.target.value)}
                placeholder="Distributor address"
                style={styles.input}
              />

              <button
                style={styles.secondaryButton}
                onClick={handleShipToDistributor}
                disabled={writeLoading}
              >
                Ship to Distributor
              </button>

              <input
                type="text"
                value={retailerAddress}
                onChange={(event) => setRetailerAddress(event.target.value)}
                placeholder="Retailer address"
                style={styles.input}
              />

              <button
                style={styles.secondaryButton}
                onClick={handleDeliverToRetailer}
                disabled={writeLoading}
              >
                Deliver to Retailer
              </button>

              <button
                style={styles.secondaryButton}
                onClick={handleMarkSold}
                disabled={writeLoading}
              >
                Mark as Sold
              </button>
            </div>
          </section>
        </section>

        <section style={styles.card}>
          <div style={styles.cardHeader}>
            <h2 style={styles.cardTitle}>Register Product via Catalog</h2>
            <span style={{ ...styles.inlineBadge, ...styles.badgeInfo }}>
              Write Transaction
            </span>
          </div>

          <div style={styles.catalogHelper}>
            Choose one realistic pharmaceutical batch from the catalog and send
            the registration transaction through MetaMask.
          </div>

          <form onSubmit={handleRegisterProduct} style={styles.registerGrid}>
            <select
              value={selectedPresetId}
              onChange={(event) => setSelectedPresetId(event.target.value)}
              style={styles.input}
            >
              {productCatalog.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.id} — {item.batchName} ({item.category})
                </option>
              ))}
            </select>

            <input
              type="number"
              min="1"
              value={registerId}
              onChange={(event) => setRegisterId(event.target.value)}
              placeholder="Product ID"
              style={styles.input}
            />
            <input
              type="text"
              value={registerBatchName}
              onChange={(event) => setRegisterBatchName(event.target.value)}
              placeholder="Batch name"
              style={styles.input}
            />
            <input
              type="text"
              value={registerMetadataHash}
              onChange={(event) => setRegisterMetadataHash(event.target.value)}
              placeholder="Metadata hash"
              style={styles.input}
            />
            <button
              type="submit"
              style={styles.primaryButton}
              disabled={writeLoading}
            >
              {writeLoading ? "Submitting..." : "Register Product"}
            </button>
          </form>
        </section>

        {lastTransaction && (
          <section style={styles.card}>
            <div style={styles.cardHeader}>
              <h2 style={styles.cardTitle}>Last Transaction</h2>
              <span
                style={{
                  ...styles.inlineBadge,
                  ...(lastTransaction.status === "success"
                    ? styles.badgeSuccess
                    : styles.badgeDanger),
                }}
              >
                {formatStageLabel(lastTransaction.status)}
              </span>
            </div>

            <div style={styles.infoGrid}>
              <InfoRow label="Action" value={lastTransaction.action} />
              <InfoRow label="Tx Hash" value={lastTransaction.txHash} mono />
              <InfoRow label="From" value={lastTransaction.from} mono />
              <InfoRow label="To" value={lastTransaction.to} mono />
              <InfoRow
                label="Block Number"
                value={String(lastTransaction.blockNumber)}
              />
              <InfoRow label="Gas Used" value={lastTransaction.gasUsed} />
              <InfoRow
                label="Gas Price"
                value={`${lastTransaction.gasPriceGwei} gwei`}
              />
              <InfoRow
                label="Total Fee"
                value={`${lastTransaction.totalFeeEth} SepoliaETH`}
              />
              <InfoRow label="Timestamp" value={lastTransaction.timestamp} />
            </div>

            <div style={styles.linkRow}>
              <a
                href={`https://sepolia.etherscan.io/tx/${lastTransaction.txHash}`}
                target="_blank"
                rel="noreferrer"
                style={styles.linkButton}
              >
                View on Sepolia Etherscan
              </a>
            </div>
          </section>
        )}

        <section style={styles.gridMain}>
          <div style={styles.leftColumn}>
            {product && (
              <section style={styles.card}>
                <div style={styles.cardHeader}>
                  <h2 style={styles.cardTitle}>Product Details</h2>
                  <span
                    style={{
                      ...styles.inlineBadge,
                      ...getBadgeStyle(productTone),
                    }}
                  >
                    {formatStageLabel(product.status)}
                  </span>
                </div>

                <div style={styles.infoGrid}>
                  <InfoRow label="Product ID" value={String(product.product_id)} />
                  <InfoRow label="Name" value={product.name} />
                  <InfoRow label="Status" value={product.status} />
                  <InfoRow label="Current Owner" value={product.current_owner} mono />
                  <InfoRow label="Notes" value={product.notes} />
                </div>
              </section>
            )}

            {tracking && (
              <section style={styles.card}>
                <div style={styles.cardHeader}>
                  <h2 style={styles.cardTitle}>Tracking History</h2>
                  <span style={{ ...styles.inlineBadge, ...styles.badgeInfo }}>
                    {tracking.history.length} event
                    {tracking.history.length === 1 ? "" : "s"}
                  </span>
                </div>

                <p style={styles.sectionNote}>{tracking.notes}</p>

                <div style={styles.timeline}>
                  {tracking.history.map((event, index) => {
                    const tone = getStatusTone(event.stage);

                    return (
                      <div key={`${event.tx_hash}-${index}`} style={styles.timelineRow}>
                        <div style={styles.timelineRail}>
                          <div
                            style={{
                              ...styles.timelineDot,
                              ...getDotStyle(tone),
                            }}
                          />
                          {index !== tracking.history.length - 1 && (
                            <div style={styles.timelineLine} />
                          )}
                        </div>

                        <div style={styles.timelineCard}>
                          <div style={styles.timelineHeader}>
                            <span
                              style={{
                                ...styles.inlineBadge,
                                ...getBadgeStyle(tone),
                              }}
                            >
                              {formatStageLabel(event.stage)}
                            </span>
                            <span style={styles.timelineIndex}>
                              Step {index + 1}
                            </span>
                          </div>

                          <div style={styles.timelineMeta}>
                            <p style={styles.metaLine}>
                              <strong>Actor:</strong>{" "}
                              <span style={styles.mono}>{event.actor}</span>
                            </p>
                            <p style={styles.metaLine}>
                              <strong>Timestamp:</strong> {event.timestamp || "N/A"}
                            </p>
                            <p style={styles.metaLine}>
                              <strong>Tx Hash:</strong>{" "}
                              {event.tx_hash ? (
                                <a
                                  href={`https://sepolia.etherscan.io/tx/${event.tx_hash}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={styles.txLink}
                                >
                                  {shortenHash(event.tx_hash)}
                                </a>
                              ) : (
                                <span style={styles.mono}>N/A</span>
                              )}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          <div style={styles.rightColumn}>
            {audit && (
              <section style={styles.card}>
                <div style={styles.cardHeader}>
                  <h2 style={styles.cardTitle}>Audit Result</h2>
                  <span
                    style={{
                      ...styles.inlineBadge,
                      ...(audit.is_valid ? styles.badgeSuccess : styles.badgeDanger),
                    }}
                  >
                    {audit.is_valid ? "Valid" : "Check Required"}
                  </span>
                </div>

                <div style={styles.auditBox}>
                  <div style={styles.auditMetric}>
                    <span style={styles.auditLabel}>Risk Level</span>
                    <span
                      style={{
                        ...styles.riskBadge,
                        ...getRiskStyle(audit.risk_level),
                      }}
                    >
                      {formatStageLabel(audit.risk_level)}
                    </span>
                  </div>

                  <div style={styles.auditMetric}>
                    <span style={styles.auditLabel}>Notes</span>
                    <p style={styles.auditText}>{audit.notes}</p>
                  </div>

                  <div style={styles.auditMetric}>
                    <span style={styles.auditLabel}>Issues</span>

                    {audit.issues.length === 0 ? (
                      <div style={styles.emptyState}>No issues detected.</div>
                    ) : (
                      <ul style={styles.issueList}>
                        {audit.issues.map((issue) => (
                          <li key={issue} style={styles.issueItem}>
                            {issue}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function InfoRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div style={styles.infoRow}>
      <span style={styles.infoLabel}>{label}</span>
      <span style={mono ? styles.infoValueMono : styles.infoValue}>{value}</span>
    </div>
  );
}

function getBadgeStyle(tone: StatusTone): React.CSSProperties {
  switch (tone) {
    case "registered":
      return styles.badgeRegistered;
    case "manufactured":
      return styles.badgeManufactured;
    case "in_transit":
      return styles.badgeTransit;
    case "delivered_to_retailer":
      return styles.badgeRetailer;
    case "sold":
      return styles.badgeSold;
    case "recalled":
      return styles.badgeRecalled;
    default:
      return styles.badgeMuted;
  }
}

function getDotStyle(tone: StatusTone): React.CSSProperties {
  switch (tone) {
    case "registered":
      return { background: "#38bdf8" };
    case "manufactured":
      return { background: "#a78bfa" };
    case "in_transit":
      return { background: "#f59e0b" };
    case "delivered_to_retailer":
      return { background: "#10b981" };
    case "sold":
      return { background: "#22c55e" };
    case "recalled":
      return { background: "#ef4444" };
    default:
      return { background: "#64748b" };
  }
}

function getRiskStyle(riskLevel: string): React.CSSProperties {
  const normalized = riskLevel.toLowerCase();
  if (normalized === "low") return styles.badgeSuccess;
  if (normalized === "medium") return styles.badgeTransit;
  if (normalized === "high") return styles.badgeDanger;
  return styles.badgeMuted;
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    width: "100%",
    background:
      "radial-gradient(circle at top, rgba(37,99,235,0.18), transparent 30%), #0f172a",
    color: "#e2e8f0",
    padding: "24px",
    fontFamily: "Arial, sans-serif",
  },
  container: {
    width: "100%",
    display: "grid",
    gap: "20px",
  },
  hero: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    flexWrap: "wrap",
    background: "rgba(15, 23, 42, 0.92)",
    border: "1px solid #334155",
    borderRadius: "22px",
    padding: "28px",
    boxShadow: "0 12px 30px rgba(0, 0, 0, 0.2)",
  },
  heroText: {
    maxWidth: "780px",
  },
  eyebrow: {
    margin: 0,
    marginBottom: "10px",
    color: "#60a5fa",
    fontSize: "0.9rem",
    fontWeight: 700,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
  },
  title: {
    margin: 0,
    fontSize: "3rem",
    lineHeight: 1.05,
  },
  subtitle: {
    marginTop: "10px",
    marginBottom: 0,
    color: "#94a3b8",
    fontSize: "1.15rem",
  },
  heroActions: {
    display: "grid",
    gap: "12px",
    minWidth: "260px",
  },
  walletPill: {
    border: "1px solid #334155",
    borderRadius: "999px",
    padding: "10px 14px",
    background: "#111827",
    color: "#cbd5e1",
    textAlign: "center",
    fontSize: "0.95rem",
  },
  gridTwo: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
    gap: "20px",
  },
  gridMain: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.8fr) minmax(320px, 1fr)",
    gap: "20px",
  },
  leftColumn: {
    display: "grid",
    gap: "20px",
    minWidth: 0,
  },
  rightColumn: {
    display: "grid",
    gap: "20px",
    alignSelf: "start",
  },
  card: {
    background: "rgba(17, 24, 39, 0.95)",
    border: "1px solid #334155",
    borderRadius: "20px",
    padding: "22px",
    boxShadow: "0 8px 22px rgba(0, 0, 0, 0.18)",
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
    marginBottom: "14px",
  },
  cardTitle: {
    margin: 0,
    fontSize: "1.65rem",
  },
  form: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
  },
  registerGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "12px",
    alignItems: "center",
  },
  input: {
    flex: "1 1 260px",
    minWidth: "220px",
    padding: "14px 16px",
    borderRadius: "12px",
    border: "1px solid #475569",
    background: "#0f172a",
    color: "#e2e8f0",
    outline: "none",
  },
  primaryButton: {
    padding: "14px 18px",
    borderRadius: "12px",
    border: "none",
    background: "linear-gradient(135deg, #2563eb, #3b82f6)",
    color: "white",
    cursor: "pointer",
    fontWeight: 700,
    minWidth: "160px",
    boxShadow: "0 8px 20px rgba(37, 99, 235, 0.3)",
  },
  secondaryButton: {
    padding: "14px 18px",
    borderRadius: "12px",
    border: "1px solid #475569",
    background: "#111827",
    color: "#e2e8f0",
    cursor: "pointer",
    fontWeight: 700,
  },
  writeActionsBox: {
    display: "grid",
    gap: "12px",
  },
  feedbackWrap: {
    display: "grid",
    gap: "12px",
  },
  alert: {
    borderRadius: "14px",
    padding: "14px 16px",
    border: "1px solid transparent",
    wordBreak: "break-word",
  },
  alertError: {
    background: "rgba(127, 29, 29, 0.28)",
    borderColor: "rgba(248, 113, 113, 0.35)",
    color: "#fecaca",
  },
  alertSuccess: {
    background: "rgba(20, 83, 45, 0.28)",
    borderColor: "rgba(74, 222, 128, 0.3)",
    color: "#bbf7d0",
  },
  inlineBadge: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "999px",
    padding: "6px 12px",
    fontSize: "0.82rem",
    fontWeight: 700,
    border: "1px solid transparent",
    whiteSpace: "nowrap",
  },
  badgeRegistered: {
    background: "rgba(56, 189, 248, 0.16)",
    borderColor: "rgba(56, 189, 248, 0.35)",
    color: "#7dd3fc",
  },
  badgeManufactured: {
    background: "rgba(167, 139, 250, 0.16)",
    borderColor: "rgba(167, 139, 250, 0.35)",
    color: "#c4b5fd",
  },
  badgeTransit: {
    background: "rgba(245, 158, 11, 0.16)",
    borderColor: "rgba(245, 158, 11, 0.35)",
    color: "#fcd34d",
  },
  badgeRetailer: {
    background: "rgba(16, 185, 129, 0.16)",
    borderColor: "rgba(16, 185, 129, 0.35)",
    color: "#6ee7b7",
  },
  badgeSold: {
    background: "rgba(34, 197, 94, 0.16)",
    borderColor: "rgba(34, 197, 94, 0.35)",
    color: "#86efac",
  },
  badgeRecalled: {
    background: "rgba(239, 68, 68, 0.16)",
    borderColor: "rgba(239, 68, 68, 0.35)",
    color: "#fca5a5",
  },
  badgeSuccess: {
    background: "rgba(34, 197, 94, 0.16)",
    borderColor: "rgba(34, 197, 94, 0.35)",
    color: "#86efac",
  },
  badgeDanger: {
    background: "rgba(239, 68, 68, 0.16)",
    borderColor: "rgba(239, 68, 68, 0.35)",
    color: "#fca5a5",
  },
  badgeInfo: {
    background: "rgba(59, 130, 246, 0.16)",
    borderColor: "rgba(59, 130, 246, 0.35)",
    color: "#93c5fd",
  },
  badgeMuted: {
    background: "rgba(100, 116, 139, 0.16)",
    borderColor: "rgba(100, 116, 139, 0.35)",
    color: "#cbd5e1",
  },
  infoGrid: {
    display: "grid",
    gap: "12px",
  },
  infoRow: {
    display: "grid",
    gap: "6px",
    padding: "12px 14px",
    borderRadius: "14px",
    background: "#0b1220",
    border: "1px solid #233047",
  },
  infoLabel: {
    color: "#94a3b8",
    fontSize: "0.9rem",
    fontWeight: 700,
  },
  infoValue: {
    color: "#e2e8f0",
    fontSize: "1rem",
    wordBreak: "break-word",
  },
  infoValueMono: {
    color: "#e2e8f0",
    fontSize: "0.98rem",
    fontFamily: "monospace",
    wordBreak: "break-all",
  },
  mutedText: {
    color: "#94a3b8",
  },
  sectionNote: {
    color: "#94a3b8",
    marginTop: 0,
    marginBottom: "16px",
  },
  timeline: {
    display: "grid",
    gap: "14px",
  },
  timelineRow: {
    display: "grid",
    gridTemplateColumns: "28px minmax(0, 1fr)",
    gap: "14px",
    alignItems: "stretch",
  },
  timelineRail: {
    display: "grid",
    justifyItems: "center",
    gridTemplateRows: "20px auto",
  },
  timelineDot: {
    width: "14px",
    height: "14px",
    borderRadius: "999px",
    marginTop: "4px",
    boxShadow: "0 0 0 4px rgba(148, 163, 184, 0.08)",
  },
  timelineLine: {
    width: "2px",
    background: "#334155",
    minHeight: "100%",
    marginTop: "4px",
  },
  timelineCard: {
    background: "#0b1220",
    border: "1px solid #233047",
    borderRadius: "16px",
    padding: "16px",
  },
  timelineHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
    marginBottom: "12px",
  },
  timelineIndex: {
    color: "#94a3b8",
    fontSize: "0.85rem",
    fontWeight: 700,
  },
  timelineMeta: {
    display: "grid",
    gap: "10px",
  },
  metaLine: {
    margin: 0,
    lineHeight: 1.5,
    wordBreak: "break-word",
  },
  mono: {
    fontFamily: "monospace",
    wordBreak: "break-all",
  },
  txLink: {
    color: "#93c5fd",
    textDecoration: "underline",
    wordBreak: "break-all",
  },
  auditBox: {
    display: "grid",
    gap: "16px",
  },
  auditMetric: {
    display: "grid",
    gap: "8px",
    padding: "14px 16px",
    borderRadius: "14px",
    background: "#0b1220",
    border: "1px solid #233047",
  },
  auditLabel: {
    color: "#94a3b8",
    fontSize: "0.88rem",
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.04em",
  },
  auditText: {
    margin: 0,
    lineHeight: 1.6,
  },
  riskBadge: {
    display: "inline-flex",
    alignSelf: "start",
    borderRadius: "999px",
    padding: "8px 12px",
    fontSize: "0.86rem",
    fontWeight: 700,
    border: "1px solid transparent",
  },
  emptyState: {
    padding: "12px 14px",
    borderRadius: "12px",
    background: "rgba(34, 197, 94, 0.1)",
    border: "1px solid rgba(34, 197, 94, 0.2)",
    color: "#bbf7d0",
  },
  issueList: {
    margin: 0,
    paddingLeft: "20px",
    display: "grid",
    gap: "8px",
  },
  issueItem: {
    color: "#fecaca",
  },
  loaderBox: {
    display: "grid",
    gap: "12px",
    justifyItems: "start",
    padding: "8px 0 4px",
  },
  inlineLoader: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
  },
  loaderText: {
    margin: 0,
    color: "#94a3b8",
  },
  spinner: {
    width: "22px",
    height: "22px",
    borderRadius: "999px",
    border: "3px solid rgba(148, 163, 184, 0.2)",
    borderTopColor: "#60a5fa",
    animation: "spin 1s linear infinite",
  },
  catalogHelper: {
    marginBottom: "14px",
    color: "#94a3b8",
    lineHeight: 1.6,
  },
  linkRow: {
    marginTop: "16px",
    display: "flex",
    flexWrap: "wrap",
    gap: "12px",
  },
  linkButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "12px 16px",
    borderRadius: "12px",
    background: "#111827",
    border: "1px solid #475569",
    color: "#e2e8f0",
    fontWeight: 700,
  },
};