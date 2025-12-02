import { useState, useCallback } from 'react';
import { useAccount, useWalletClient } from 'wagmi';
import { Contract, BrowserProvider } from 'ethers';
import { PRIVATE_AUCTION_ABI, PRIVATE_AUCTION_ADDRESS } from '@/lib/PrivateAuctionABI';
import { encryptUint64, initializeFHE, waitForFHE } from '@/lib/fhe';
import { toast } from 'sonner';
import {
  toastTxPending,
  toastTxSuccess,
  toastTxError,
  toastUserRejected,
  toastInfo
} from '@/lib/toast-utils';

export const usePrivateAuction = () => {
  const { address } = useAccount();
  const { data: walletClient } = useWalletClient();
  const [isLoading, setIsLoading] = useState(false);

  const getContract = useCallback(async () => {
    if (!walletClient) throw new Error('Wallet not connected');
    const provider = new BrowserProvider(walletClient as any);
    const signer = await provider.getSigner();
    return new Contract(PRIVATE_AUCTION_ADDRESS, PRIVATE_AUCTION_ABI, signer);
  }, [walletClient]);

  const placeBid = useCallback(async (auctionId: number, bidAmount: number) => {
    if (!address) {
      toast.error('Connect wallet first');
      return;
    }

    setIsLoading(true);
    let txHash: `0x${string}` | undefined;

    try {
      const contract = await getContract();
      const auctionInfo = await contract.getAuctionInfo(auctionId);
      const seller = auctionInfo[0];

      if (seller.toLowerCase() === address.toLowerCase()) {
        toast.error('Sellers cannot bid on their own auctions');
        throw new Error('Sellers cannot bid on their own auctions');
      }

      toastInfo('Waiting for FHE SDK...');
      const sdkReady = await waitForFHE(10000);
      if (!sdkReady) {
        throw new Error('FHE SDK failed to load');
      }

      toastInfo('Encrypting bid with FHE...');
      await initializeFHE();

      const encrypted = await encryptUint64(bidAmount, PRIVATE_AUCTION_ADDRESS, address);

      toastInfo('Please confirm transaction in wallet...');
      const tx = await contract.placeBid(auctionId, encrypted.data, encrypted.signature);
      txHash = tx.hash as `0x${string}`;

      // Show pending toast with hash link
      toastTxPending(txHash, 'Placing encrypted bid...');

      // Wait for confirmation
      const receipt = await tx.wait();

      if (receipt.status === 1) {
        toastTxSuccess(txHash, 'Bid placed successfully!');
      } else {
        toastTxError(txHash, 'Transaction reverted');
      }

      return tx;
    } catch (error: any) {
      // Check if user rejected
      if (error.code === 4001 || error.message?.includes('user rejected')) {
        toastUserRejected();
      } else {
        toastTxError(txHash, error);
      }
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [address, getContract]);

  const createAuction = useCallback(async (
    itemName: string,
    itemDescription: string,
    ipfsHash: string,
    durationInDays: number,
    reservePrice: number
  ) => {
    if (!address) {
      toast.error('Connect wallet first');
      return;
    }

    setIsLoading(true);
    let txHash: `0x${string}` | undefined;

    try {
      const contract = await getContract();
      const durationSeconds = durationInDays * 24 * 60 * 60;

      toastInfo('Please confirm transaction in wallet...');
      const tx = await contract.createAuctionPlaintext(
        itemName,
        itemDescription,
        ipfsHash,
        durationSeconds,
        reservePrice
      );
      txHash = tx.hash as `0x${string}`;

      // Show pending toast with hash link
      toastTxPending(txHash, 'Creating auction...');

      // Wait for confirmation
      const receipt = await tx.wait();

      if (receipt.status === 1) {
        toastTxSuccess(txHash, 'Auction created successfully!');
      } else {
        toastTxError(txHash, 'Transaction reverted');
      }

      return tx;
    } catch (error: any) {
      // Check if user rejected
      if (error.code === 4001 || error.message?.includes('user rejected')) {
        toastUserRejected();
      } else {
        toastTxError(txHash, error);
      }
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [address, getContract]);

  const endAuction = useCallback(async (auctionId: number) => {
    if (!address) {
      toast.error('Connect wallet first');
      return;
    }

    setIsLoading(true);
    let txHash: `0x${string}` | undefined;

    try {
      const contract = await getContract();

      toastInfo('Please confirm transaction in wallet...');
      const tx = await contract.endAuction(auctionId);
      txHash = tx.hash as `0x${string}`;

      toastTxPending(txHash, 'Ending auction...');

      const receipt = await tx.wait();

      if (receipt.status === 1) {
        toastTxSuccess(txHash, 'Auction ended successfully!');
      } else {
        toastTxError(txHash, 'Transaction reverted');
      }

      return tx;
    } catch (error: any) {
      if (error.code === 4001 || error.message?.includes('user rejected')) {
        toastUserRejected();
      } else {
        toastTxError(txHash, error);
      }
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [address, getContract]);

  const settleAuction = useCallback(async (auctionId: number) => {
    if (!address) {
      toast.error('Connect wallet first');
      return;
    }

    setIsLoading(true);
    let txHash: `0x${string}` | undefined;

    try {
      const contract = await getContract();

      toastInfo('Please confirm transaction in wallet...');
      const tx = await contract.settleAuction(auctionId);
      txHash = tx.hash as `0x${string}`;

      toastTxPending(txHash, 'Settling auction...');

      const receipt = await tx.wait();

      if (receipt.status === 1) {
        toastTxSuccess(txHash, 'Auction settled successfully!');
      } else {
        toastTxError(txHash, 'Transaction reverted');
      }

      return tx;
    } catch (error: any) {
      if (error.code === 4001 || error.message?.includes('user rejected')) {
        toastUserRejected();
      } else {
        toastTxError(txHash, error);
      }
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [address, getContract]);

  const cancelAuction = useCallback(async (auctionId: number) => {
    if (!address) {
      toast.error('Connect wallet first');
      return;
    }

    setIsLoading(true);
    let txHash: `0x${string}` | undefined;

    try {
      const contract = await getContract();

      toastInfo('Please confirm transaction in wallet...');
      const tx = await contract.cancelAuction(auctionId);
      txHash = tx.hash as `0x${string}`;

      toastTxPending(txHash, 'Canceling auction...');

      const receipt = await tx.wait();

      if (receipt.status === 1) {
        toastTxSuccess(txHash, 'Auction canceled successfully!');
      } else {
        toastTxError(txHash, 'Transaction reverted');
      }

      return tx;
    } catch (error: any) {
      if (error.code === 4001 || error.message?.includes('user rejected')) {
        toastUserRejected();
      } else {
        toastTxError(txHash, error);
      }
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [address, getContract]);

  const withdrawBid = useCallback(async (bidId: number) => {
    if (!address) {
      toast.error('Connect wallet first');
      return;
    }

    setIsLoading(true);
    let txHash: `0x${string}` | undefined;

    try {
      const contract = await getContract();

      toastInfo('Please confirm transaction in wallet...');
      const tx = await contract.withdrawBid(bidId);
      txHash = tx.hash as `0x${string}`;

      toastTxPending(txHash, 'Withdrawing bid...');

      const receipt = await tx.wait();

      if (receipt.status === 1) {
        toastTxSuccess(txHash, 'Bid withdrawn successfully!');
      } else {
        toastTxError(txHash, 'Transaction reverted');
      }

      return tx;
    } catch (error: any) {
      if (error.code === 4001 || error.message?.includes('user rejected')) {
        toastUserRejected();
      } else {
        toastTxError(txHash, error);
      }
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [address, getContract]);

  const getAuctionInfo = useCallback(async (auctionId: number) => {
    const contract = await getContract();
    return await contract.getAuctionInfo(auctionId);
  }, [getContract]);

  const getBidInfo = useCallback(async (bidId: number) => {
    const contract = await getContract();
    return await contract.getBidInfo(bidId);
  }, [getContract]);

  const getAuctionBids = useCallback(async (auctionId: number) => {
    const contract = await getContract();
    return await contract.getAuctionBids(auctionId);
  }, [getContract]);

  const getUserBids = useCallback(async (userAddress: string) => {
    const contract = await getContract();
    return await contract.getUserBids(userAddress);
  }, [getContract]);

  return {
    placeBid,
    createAuction,
    endAuction,
    settleAuction,
    cancelAuction,
    withdrawBid,
    getAuctionInfo,
    getBidInfo,
    getAuctionBids,
    getUserBids,
    isLoading
  };
};
