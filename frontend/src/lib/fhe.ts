import { bytesToHex, getAddress } from "viem";
import type { Address } from "viem";
import { PRIVATE_AUCTION_ADDRESS } from "@/lib/PrivateAuctionABI";

declare global {
    interface Window {
        RelayerSDK?: any;
        relayerSDK?: any;
        ethereum?: any;
        okxwallet?: any;
    }
}

let fheInstance: any = null;

const getSDK = () => {
    if (typeof window === "undefined") {
        throw new Error("FHE SDK requires a browser environment");
    }
    const sdk = window.RelayerSDK || window.relayerSDK;
    if (!sdk) {
        throw new Error("Relayer SDK not loaded. Ensure the CDN script tag is present.");
    }
    return sdk;
};

export const initializeFHE = async (provider?: any) => {
    if (fheInstance) return fheInstance;
    if (typeof window === "undefined") {
        throw new Error("FHE SDK requires a browser environment");
    }

    const ethereumProvider =
        provider || window.ethereum || window.okxwallet?.provider || window.okxwallet;
    if (!ethereumProvider) {
        throw new Error("No wallet provider detected. Connect a wallet first.");
    }

    const sdk = getSDK();
    const { initSDK, createInstance, SepoliaConfig } = sdk;
    await initSDK();
    const config = { ...SepoliaConfig, network: ethereumProvider };
    fheInstance = await createInstance(config);
    return fheInstance;
};

const getInstance = async (provider?: any) => {
    if (fheInstance) return fheInstance;
    return initializeFHE(provider);
};

export const getFHEInstance = (): any => {
    return fheInstance;
};

export const resetFheInstance = (): void => {
    fheInstance = null;
};

/**
 * Encrypt a uint64 value for auction bids
 * @param value - The bid amount to encrypt
 * @param contractAddress - The contract address
 * @param userAddress - The user's wallet address
 * @param provider - Optional ethereum provider
 */
export const encryptUint64 = async (
    value: number | bigint,
    contractAddress: string,
    userAddress: string,
    provider?: any
): Promise<{ data: `0x${string}`; signature: `0x${string}` }> => {
    console.log('[FHE] Encrypting uint64:', value);
    const instance = await getInstance(provider);
    const contractAddr = getAddress(contractAddress);
    const userAddr = getAddress(userAddress);

    console.log('[FHE] Creating encrypted input for:', {
        contract: contractAddr,
        user: userAddr,
    });

    const input = instance.createEncryptedInput(contractAddr, userAddr);
    input.add64(BigInt(value));

    console.log('[FHE] Encrypting input...');
    const { handles, inputProof } = await input.encrypt();
    console.log('[FHE] Encryption complete, handles:', handles.length);

    if (handles.length < 1) {
        throw new Error('FHE SDK returned insufficient handles');
    }

    return {
        data: bytesToHex(handles[0]) as `0x${string}`,
        signature: bytesToHex(inputProof) as `0x${string}`,
    };
};

/**
 * Encrypt a uint32 value
 */
export const encryptUint32 = async (
    value: number,
    contractAddress: string,
    userAddress: string,
    provider?: any
): Promise<{ data: `0x${string}`; signature: `0x${string}` }> => {
    const instance = await getInstance(provider);
    const contractAddr = getAddress(contractAddress);
    const userAddr = getAddress(userAddress);

    const input = instance.createEncryptedInput(contractAddr, userAddr);
    input.add32(value);

    const { handles, inputProof } = await input.encrypt();

    if (handles.length < 1) {
        throw new Error('FHE SDK returned insufficient handles');
    }

    return {
        data: bytesToHex(handles[0]) as `0x${string}`,
        signature: bytesToHex(inputProof) as `0x${string}`,
    };
};

/**
 * Encrypt a uint16 value
 */
export const encryptUint16 = async (
    value: number,
    contractAddress: string,
    userAddress: string,
    provider?: any
): Promise<{ data: `0x${string}`; signature: `0x${string}` }> => {
    const instance = await getInstance(provider);
    const contractAddr = getAddress(contractAddress);
    const userAddr = getAddress(userAddress);

    const input = instance.createEncryptedInput(contractAddr, userAddr);
    input.add16(value);

    const { handles, inputProof } = await input.encrypt();

    if (handles.length < 1) {
        throw new Error('FHE SDK returned insufficient handles');
    }

    return {
        data: bytesToHex(handles[0]) as `0x${string}`,
        signature: bytesToHex(inputProof) as `0x${string}`,
    };
};

/**
 * Encrypt a uint8 value
 */
export const encryptUint8 = async (
    value: number,
    contractAddress: string,
    userAddress: string,
    provider?: any
): Promise<{ data: `0x${string}`; signature: `0x${string}` }> => {
    const instance = await getInstance(provider);
    const contractAddr = getAddress(contractAddress);
    const userAddr = getAddress(userAddress);

    const input = instance.createEncryptedInput(contractAddr, userAddr);
    input.add8(value);

    const { handles, inputProof } = await input.encrypt();

    if (handles.length < 1) {
        throw new Error('FHE SDK returned insufficient handles');
    }

    return {
        data: bytesToHex(handles[0]) as `0x${string}`,
        signature: bytesToHex(inputProof) as `0x${string}`,
    };
};

/**
 * Encrypt a bid amount for auction
 * @param bidAmount - The bid amount in wei
 * @param userAddress - The user's wallet address
 * @param provider - Optional ethereum provider
 */
export const encryptBidAmount = async (
    bidAmount: number | bigint,
    userAddress: Address,
    provider?: any
): Promise<{
    handle: `0x${string}`;
    proof: `0x${string}`;
}> => {
    console.log('[FHE] Encrypting bid amount:', bidAmount);
    const result = await encryptUint64(bidAmount, PRIVATE_AUCTION_ADDRESS, userAddress, provider);

    return {
        handle: result.data,
        proof: result.signature,
    };
};

/**
 * Request decryption of an encrypted value
 */
export const requestDecryption = async (
    handle: string
): Promise<number> => {
    const fhe = getFHEInstance();
    if (!fhe) throw new Error('FHE not initialized');

    try {
        const values = await fhe.publicDecrypt([handle]);
        const decryptedValue = Number(values[handle]);
        return decryptedValue;
    } catch (error: any) {
        if (error?.message?.includes('Failed to fetch')) {
            throw new Error('Decryption service unavailable');
        }
        if (error?.message?.includes('not authorized')) {
            throw new Error('Unauthorized decryption');
        }
        throw error;
    }
};

/**
 * Check if FHE SDK is loaded and ready
 */
export const isFHEReady = (): boolean => {
    if (typeof window === "undefined") return false;
    return !!(window.RelayerSDK || window.relayerSDK);
};

export const isFheInitialized = (): boolean => {
    return fheInstance !== null;
};

export const isSDKLoaded = isFHEReady;

/**
 * Wait for FHE SDK to be loaded (with timeout)
 */
export const waitForFHE = async (timeoutMs: number = 10000): Promise<boolean> => {
    const startTime = Date.now();

    while (Date.now() - startTime < timeoutMs) {
        if (isFHEReady()) {
            return true;
        }
        await new Promise(resolve => setTimeout(resolve, 100));
    }

    return false;
};

/**
 * Get FHE status for debugging
 */
export const getFHEStatus = (): {
    sdkLoaded: boolean;
    instanceReady: boolean;
} => {
    return {
        sdkLoaded: isFHEReady(),
        instanceReady: fheInstance !== null,
    };
};
