export const supplyChainAbi = [
  "function registerProduct(uint256 productId, string batchName, string metadataHash) external",
  "function markAsManufactured(uint256 productId) external",
  "function shipToDistributor(uint256 productId, address distributor) external",
  "function deliverToRetailer(uint256 productId, address retailer) external",
  "function markAsSold(uint256 productId) external",
  "function getProduct(uint256 productId) external view returns (tuple(uint256 productId,string batchName,string metadataHash,address manufacturer,address currentOwner,uint8 state,uint256 createdAt,uint256 updatedAt,bool exists))",
  "function getProductState(uint256 productId) external view returns (uint8)",
  "function productExistsById(uint256 productId) external view returns (bool)",
  "function MANUFACTURER_ROLE() external view returns (bytes32)",
  "function DISTRIBUTOR_ROLE() external view returns (bytes32)",
  "function RETAILER_ROLE() external view returns (bytes32)",
  "function hasRole(bytes32 role, address account) external view returns (bool)"
];