import { BrowserProvider, Contract, formatEther, formatUnits } from "ethers";
import { CONTRACT_ADDRESS, CHAIN_ID } from "./contracts";
import { supplyChainAbi } from "./contractAbi";

type EthereumRequestArgs = {
  method: string;
  params?: unknown[] | object;
};

type EthereumProviderLike = {
  request?: (args: EthereumRequestArgs) => Promise<unknown>;
};

type EthereumWindow = Window & {
  ethereum?: EthereumProviderLike;
};

export type TransactionSummary = {
  action: string;
  txHash: string;
  from: string;
  to: string;
  blockNumber: number;
  gasUsed: string;
  gasPriceGwei: string;
  totalFeeEth: string;
  timestamp: string;
  status: string;
};

function getEthereum() {
  if (typeof window === "undefined") {
    throw new Error("Browser window is not available.");
  }

  const ethereum = (window as EthereumWindow).ethereum;

  if (!ethereum) {
    throw new Error("MetaMask is not installed.");
  }

  return ethereum;
}

export async function getBrowserProvider(): Promise<BrowserProvider> {
  const ethereum = getEthereum();
  return new BrowserProvider(ethereum as never);
}

export async function getCurrentChainId(): Promise<number> {
  const provider = await getBrowserProvider();
  const network = await provider.getNetwork();
  return Number(network.chainId);
}

export async function connectWallet(): Promise<string> {
  await ensureCorrectNetwork();
  const provider = await getBrowserProvider();
  const signer = await provider.getSigner();
  return signer.getAddress();
}

export async function ensureCorrectNetwork(): Promise<void> {
  const ethereum = getEthereum();
  const currentChainId = await getCurrentChainId();

  if (currentChainId === CHAIN_ID) {
    return;
  }

  const hexChainId = `0x${CHAIN_ID.toString(16)}`;

  try {
    await ethereum.request?.({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: hexChainId }],
    });
  } catch (switchError: unknown) {
    const err = switchError as { code?: number };

    if (err.code === 4902) {
      await ethereum.request?.({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: hexChainId,
            chainName: "Sepolia",
            nativeCurrency: {
              name: "Sepolia ETH",
              symbol: "ETH",
              decimals: 18,
            },
            rpcUrls: [process.env.NEXT_PUBLIC_RPC_URL || ""],
            blockExplorerUrls: ["https://sepolia.etherscan.io"],
          },
        ],
      });
    } else {
      throw new Error(
        `Wrong network detected. Please switch MetaMask to Sepolia (chain ID ${CHAIN_ID}).`
      );
    }
  }

  const updatedChainId = await getCurrentChainId();
  if (updatedChainId !== CHAIN_ID) {
    throw new Error(
      `Wrong network detected. Please switch MetaMask to Sepolia (chain ID ${CHAIN_ID}).`
    );
  }
}

export async function getSupplyChainWriteContract(): Promise<Contract> {
  await ensureCorrectNetwork();
  const provider = await getBrowserProvider();
  const signer = await provider.getSigner();
  return new Contract(CONTRACT_ADDRESS, supplyChainAbi, signer);
}

async function buildTransactionSummary(
  action: string,
  txHash: string
): Promise<TransactionSummary> {
  const provider = await getBrowserProvider();
  const receipt = await provider.getTransactionReceipt(txHash);
  const tx = await provider.getTransaction(txHash);

  if (!receipt || !tx) {
    throw new Error("Could not retrieve transaction details.");
  }

  const block = await provider.getBlock(receipt.blockNumber);

  const receiptLike = receipt as unknown as {
    gasPrice?: bigint;
    fee?: bigint;
    gasUsed?: bigint;
    status?: number;
  };

  const gasUsed = receiptLike.gasUsed ?? 0n;
  const gasPriceWei = receiptLike.gasPrice ?? 0n;
  const totalFeeWei = receiptLike.fee ?? gasUsed * gasPriceWei;

  return {
    action,
    txHash,
    from: tx.from,
    to: tx.to || CONTRACT_ADDRESS,
    blockNumber: receipt.blockNumber,
    gasUsed: gasUsed.toString(),
    gasPriceGwei: formatUnits(gasPriceWei, "gwei"),
    totalFeeEth: formatEther(totalFeeWei),
    timestamp: block
      ? new Date(Number(block.timestamp) * 1000).toISOString()
      : "N/A",
    status: receiptLike.status === 1 ? "success" : "failed",
  };
}

export async function registerProductWithWallet(
  productId: number,
  batchName: string,
  metadataHash: string
): Promise<TransactionSummary> {
  const contract = await getSupplyChainWriteContract();
  const tx = await contract.registerProduct(productId, batchName, metadataHash);
  await tx.wait();
  return buildTransactionSummary("register_product", tx.hash);
}

export async function markAsManufacturedWithWallet(
  productId: number
): Promise<TransactionSummary> {
  const contract = await getSupplyChainWriteContract();
  const tx = await contract.markAsManufactured(productId);
  await tx.wait();
  return buildTransactionSummary("mark_as_manufactured", tx.hash);
}

export async function shipToDistributorWithWallet(
  productId: number,
  distributorAddress: string
): Promise<TransactionSummary> {
  const contract = await getSupplyChainWriteContract();
  const tx = await contract.shipToDistributor(productId, distributorAddress);
  await tx.wait();
  return buildTransactionSummary("ship_to_distributor", tx.hash);
}

export async function deliverToRetailerWithWallet(
  productId: number,
  retailerAddress: string
): Promise<TransactionSummary> {
  const contract = await getSupplyChainWriteContract();
  const tx = await contract.deliverToRetailer(productId, retailerAddress);
  await tx.wait();
  return buildTransactionSummary("deliver_to_retailer", tx.hash);
}

export async function markAsSoldWithWallet(
  productId: number
): Promise<TransactionSummary> {
  const contract = await getSupplyChainWriteContract();
  const tx = await contract.markAsSold(productId);
  await tx.wait();
  return buildTransactionSummary("mark_as_sold", tx.hash);
}

export function formatWalletError(error: unknown): string {
  const fallback = "Transaction failed. Please try again.";

  if (!error || typeof error !== "object") {
    return fallback;
  }

  const err = error as {
    code?: string | number;
    shortMessage?: string;
    message?: string;
    reason?: string;
    info?: {
      error?: {
        code?: number;
        message?: string;
      };
    };
  };

  const rawMessage =
    err.shortMessage ||
    err.reason ||
    err.message ||
    err.info?.error?.message ||
    "";

  const lower = rawMessage.toLowerCase();

  if (
    err.code === "ACTION_REJECTED" ||
    err.code === 4001 ||
    lower.includes("user denied")
  ) {
    return "Transaction cancelled in MetaMask.";
  }

  if (lower.includes("insufficient funds")) {
    return "Not enough Sepolia ETH to pay gas fees.";
  }

  if (lower.includes("wrong network")) {
    return `Wrong network detected. Please switch MetaMask to Sepolia (chain ID ${CHAIN_ID}).`;
  }

  if (lower.includes("caller is not a manufacturer")) {
    return "This wallet does not have the manufacturer role required to perform this action.";
  }

  if (lower.includes("caller is not a distributor")) {
    return "This wallet does not have the distributor role required to perform this action.";
  }

  if (lower.includes("caller is not a retailer")) {
    return "This wallet does not have the retailer role required to perform this action.";
  }

  if (lower.includes("target address is not a distributor")) {
    return "The selected distributor address does not have the distributor role.";
  }

  if (lower.includes("target address is not a retailer")) {
    return "The selected retailer address does not have the retailer role.";
  }

  if (lower.includes("product already exists")) {
    return "This product ID already exists on-chain.";
  }

  if (lower.includes("product is not in transit")) {
    return "The product must be in transit before delivery to retailer.";
  }

  if (lower.includes("product is not with the retailer")) {
    return "The product must be with the retailer before it can be marked as sold.";
  }

  if (lower.includes("product must be manufactured first")) {
    return "The product must be manufactured before it can be shipped.";
  }

  if (lower.includes("invalid state transition")) {
    return "This action is not allowed from the product's current state.";
  }

  return rawMessage || fallback;
}