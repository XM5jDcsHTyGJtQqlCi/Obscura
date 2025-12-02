import { toast } from "sonner";
import { ExternalLink } from "lucide-react";

const SEPOLIA_EXPLORER = "https://sepolia.etherscan.io/tx";

/**
 * Show transaction pending toast with loading spinner
 */
export const toastTxPending = (hash: `0x${string}`, message?: string) => {
  toast.loading(
    <div className="flex items-center gap-2">
      <span>{message || "Transaction submitted..."}</span>
      <a
        href={`${SEPOLIA_EXPLORER}/${hash}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-blue-500 hover:underline"
        onClick={(e) => e.stopPropagation()}
      >
        View
        <ExternalLink className="h-3 w-3" />
      </a>
    </div>,
    {
      id: hash,
      duration: Infinity
    }
  );
};

/**
 * Show transaction success toast with Etherscan link
 */
export const toastTxSuccess = (hash: `0x${string}`, message: string) => {
  toast.success(
    <div className="flex flex-col gap-1">
      <div className="font-semibold">{message}</div>
      <a
        href={`${SEPOLIA_EXPLORER}/${hash}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-sm text-blue-500 hover:underline"
        onClick={(e) => e.stopPropagation()}
      >
        View on Etherscan
        <ExternalLink className="h-3 w-3" />
      </a>
    </div>,
    {
      id: hash,
      duration: 5000
    }
  );
};

/**
 * Show transaction error toast with optional Etherscan link
 */
export const toastTxError = (hash: `0x${string}` | undefined, error: Error | string) => {
  const errorMessage = typeof error === 'string' ? error : (error.message || "Transaction failed");

  // Parse common error messages
  let displayMessage = errorMessage;
  if (errorMessage.includes("user rejected")) {
    displayMessage = "Transaction rejected by user";
  } else if (errorMessage.includes("insufficient funds")) {
    displayMessage = "Insufficient funds for transaction";
  } else if (errorMessage.includes("nonce")) {
    displayMessage = "Transaction nonce error, please try again";
  } else if (errorMessage.length > 100) {
    displayMessage = errorMessage.substring(0, 100) + "...";
  }

  toast.error(
    <div className="flex flex-col gap-1">
      <div className="font-semibold">Transaction Failed</div>
      <div className="text-sm text-muted-foreground">{displayMessage}</div>
      {hash && (
        <a
          href={`${SEPOLIA_EXPLORER}/${hash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm text-blue-500 hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          View on Etherscan
          <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>,
    {
      id: hash || `error-${Date.now()}`,
      duration: 7000
    }
  );
};

/**
 * Show user rejected transaction toast
 */
export const toastUserRejected = () => {
  toast.error("Transaction rejected by user", {
    duration: 3000
  });
};

/**
 * Show info toast for non-transaction notifications
 */
export const toastInfo = (message: string) => {
  toast.info(message, {
    duration: 3000
  });
};

/**
 * Dismiss toast by ID (usually transaction hash)
 */
export const dismissTxToast = (hash: `0x${string}`) => {
  toast.dismiss(hash);
};
