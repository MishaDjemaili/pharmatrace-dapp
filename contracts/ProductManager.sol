// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title ProductManager
 * @dev Base storage contract for pharmaceutical product records.
 *
 * This contract is intentionally separated from the main SupplyChain contract
 * so the storage model is easier to explain, test, and extend in the coursework.
 */
abstract contract ProductManager {
    enum ProductState {
        Registered,
        Manufactured,
        InTransit,
        DeliveredToRetailer,
        Sold,
        Recalled
    }

    struct Product {
        uint256 productId;
        string batchName;
        string metadataHash;
        address manufacturer;
        address currentOwner;
        ProductState state;
        uint256 createdAt;
        uint256 updatedAt;
        bool exists;
    }

    mapping(uint256 => Product) internal products;

    modifier productExists(uint256 productId) {
        require(products[productId].exists, "Product does not exist");
        _;
    }

    function _createProduct(
        uint256 productId,
        string memory batchName,
        string memory metadataHash,
        address manufacturer
    ) internal {
        products[productId] = Product({
            productId: productId,
            batchName: batchName,
            metadataHash: metadataHash,
            manufacturer: manufacturer,
            currentOwner: manufacturer,
            state: ProductState.Registered,
            createdAt: block.timestamp,
            updatedAt: block.timestamp,
            exists: true
        });
    }

    function _updateProductState(
        uint256 productId,
        ProductState newState
    ) internal productExists(productId) {
        products[productId].state = newState;
        products[productId].updatedAt = block.timestamp;
    }

    function _updateProductOwner(
        uint256 productId,
        address newOwner
    ) internal productExists(productId) {
        products[productId].currentOwner = newOwner;
        products[productId].updatedAt = block.timestamp;
    }

    function _productExists(uint256 productId) internal view returns (bool) {
        return products[productId].exists;
    }

    function getProduct(
        uint256 productId
    ) public view productExists(productId) returns (Product memory) {
        return products[productId];
    }

    function getProductState(
        uint256 productId
    ) public view productExists(productId) returns (ProductState) {
        return products[productId].state;
    }

    function productExistsById(uint256 productId) public view returns (bool) {
        return products[productId].exists;
    }
}
