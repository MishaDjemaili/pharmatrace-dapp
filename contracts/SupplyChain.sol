// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./RoleManager.sol";

/**
 * @title SupplyChain
 * @dev Main PharmaTrace smart contract for tracking pharmaceutical products
 *      across a supply-chain lifecycle.
 */
contract SupplyChain is RoleManager {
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

    mapping(uint256 => Product) private products;

    event ProductRegistered(
        uint256 indexed productId,
        string batchName,
        string metadataHash,
        address indexed manufacturer,
        uint256 timestamp
    );

    event ProductStateChanged(
        uint256 indexed productId,
        ProductState previousState,
        ProductState newState,
        address indexed updatedBy,
        uint256 timestamp
    );

    event ProductOwnershipTransferred(
        uint256 indexed productId,
        address indexed previousOwner,
        address indexed newOwner,
        uint256 timestamp
    );

    constructor(address admin) RoleManager(admin) {}

    modifier productExists(uint256 productId) {
        require(products[productId].exists, "Product does not exist");
        _;
    }

    modifier onlyManufacturer() {
        require(hasRole(MANUFACTURER_ROLE, msg.sender), "Caller is not a manufacturer");
        _;
    }

    modifier onlyDistributor() {
        require(hasRole(DISTRIBUTOR_ROLE, msg.sender), "Caller is not a distributor");
        _;
    }

    modifier onlyRetailer() {
        require(hasRole(RETAILER_ROLE, msg.sender), "Caller is not a retailer");
        _;
    }

    function registerProduct(
        uint256 productId,
        string calldata batchName,
        string calldata metadataHash
    ) external onlyManufacturer {
        require(productId > 0, "Invalid product ID");
        require(!products[productId].exists, "Product already exists");
        require(bytes(batchName).length > 0, "Batch name is required");

        products[productId] = Product({
            productId: productId,
            batchName: batchName,
            metadataHash: metadataHash,
            manufacturer: msg.sender,
            currentOwner: msg.sender,
            state: ProductState.Registered,
            createdAt: block.timestamp,
            updatedAt: block.timestamp,
            exists: true
        });

        emit ProductRegistered(
            productId,
            batchName,
            metadataHash,
            msg.sender,
            block.timestamp
        );
    }

    function markAsManufactured(uint256 productId)
        external
        onlyManufacturer
        productExists(productId)
    {
        Product storage product = products[productId];

        require(product.manufacturer == msg.sender, "Only the product manufacturer can update this product");
        require(product.state == ProductState.Registered, "Invalid state transition");

        ProductState previousState = product.state;
        product.state = ProductState.Manufactured;
        product.updatedAt = block.timestamp;

        emit ProductStateChanged(
            productId,
            previousState,
            product.state,
            msg.sender,
            block.timestamp
        );
    }

    function shipToDistributor(uint256 productId, address distributor)
        external
        onlyManufacturer
        productExists(productId)
    {
        Product storage product = products[productId];

        require(product.manufacturer == msg.sender, "Only the product manufacturer can ship this product");
        require(hasRole(DISTRIBUTOR_ROLE, distributor), "Target address is not a distributor");
        require(product.state == ProductState.Manufactured, "Product must be manufactured first");

        address previousOwner = product.currentOwner;
        ProductState previousState = product.state;

        product.currentOwner = distributor;
        product.state = ProductState.InTransit;
        product.updatedAt = block.timestamp;

        emit ProductOwnershipTransferred(
            productId,
            previousOwner,
            distributor,
            block.timestamp
        );

        emit ProductStateChanged(
            productId,
            previousState,
            product.state,
            msg.sender,
            block.timestamp
        );
    }

    function deliverToRetailer(uint256 productId, address retailer)
        external
        onlyDistributor
        productExists(productId)
    {
        Product storage product = products[productId];

        require(product.currentOwner == msg.sender, "Only the assigned distributor can deliver this product");
        require(hasRole(RETAILER_ROLE, retailer), "Target address is not a retailer");
        require(product.state == ProductState.InTransit, "Product is not in transit");

        address previousOwner = product.currentOwner;
        ProductState previousState = product.state;

        product.currentOwner = retailer;
        product.state = ProductState.DeliveredToRetailer;
        product.updatedAt = block.timestamp;

        emit ProductOwnershipTransferred(
            productId,
            previousOwner,
            retailer,
            block.timestamp
        );

        emit ProductStateChanged(
            productId,
            previousState,
            product.state,
            msg.sender,
            block.timestamp
        );
    }

    function markAsSold(uint256 productId)
        external
        onlyRetailer
        productExists(productId)
    {
        Product storage product = products[productId];

        require(product.currentOwner == msg.sender, "Only the assigned retailer can sell this product");
        require(product.state == ProductState.DeliveredToRetailer, "Product is not with the retailer");

        ProductState previousState = product.state;
        product.state = ProductState.Sold;
        product.updatedAt = block.timestamp;

        emit ProductStateChanged(
            productId,
            previousState,
            product.state,
            msg.sender,
            block.timestamp
        );
    }

    function recallProduct(uint256 productId)
        external
        productExists(productId)
    {
        Product storage product = products[productId];

        require(
            hasRole(REGULATOR_ROLE, msg.sender) || hasRole(DEFAULT_ADMIN_ROLE, msg.sender),
            "Caller is not authorised to recall products"
        );
        require(product.state != ProductState.Recalled, "Product is already recalled");

        ProductState previousState = product.state;
        product.state = ProductState.Recalled;
        product.updatedAt = block.timestamp;

        emit ProductStateChanged(
            productId,
            previousState,
            product.state,
            msg.sender,
            block.timestamp
        );
    }

    function getProduct(uint256 productId)
        external
        view
        productExists(productId)
        returns (Product memory)
    {
        return products[productId];
    }

    function getProductState(uint256 productId)
        external
        view
        productExists(productId)
        returns (ProductState)
    {
        return products[productId].state;
    }

    function productExistsById(uint256 productId) external view returns (bool) {
        return products[productId].exists;
    }
}
