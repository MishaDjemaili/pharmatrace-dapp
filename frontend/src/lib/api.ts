declare const process: any;

const API_BASE_URL =
  process.env.NEXT_PUBLIC_BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";

async function safeFetch<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    cache: "no-store",
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export interface HealthResponse {
  status: string;
  service: string;
  environment: string;
  version: string;
  network: {
    rpc_url_configured: boolean;
    connected: boolean;
    expected_chain_id: number | null;
    actual_chain_id: number | null;
    contract_address: string;
    contract_loaded?: boolean;
  };
}

export interface ProductResponse {
  product_id: number;
  name: string;
  status: string;
  current_owner: string;
  notes: string;
}

export interface TrackingEvent {
  stage: string;
  actor: string;
  timestamp: string | null;
  tx_hash: string | null;
}

export interface TrackingResponse {
  product_id: number;
  history: TrackingEvent[];
  notes: string;
}

export interface AuditResponse {
  product_id: number;
  is_valid: boolean;
  risk_level: string;
  issues: string[];
  notes: string;
}

export async function getHealth(): Promise<HealthResponse> {
  return safeFetch<HealthResponse>(`${API_BASE_URL}/health`);
}

export async function getProduct(productId: number): Promise<ProductResponse> {
  return safeFetch<ProductResponse>(`${API_BASE_URL}/products/${productId}`);
}

export async function getTracking(productId: number): Promise<TrackingResponse> {
  return safeFetch<TrackingResponse>(`${API_BASE_URL}/tracking/${productId}/history`);
}

export async function getAudit(productId: number): Promise<AuditResponse> {
  return safeFetch<AuditResponse>(`${API_BASE_URL}/audit/${productId}`);
}