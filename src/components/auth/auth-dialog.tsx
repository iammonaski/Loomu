"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { CircleNotch, GoogleLogo, X } from "@phosphor-icons/react/dist/ssr";
import { authClient } from "@/client/auth";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SignInPanelProps {
  callbackURL?: string;
  asDialog?: boolean;
  className?: string;
}

export function SignInPanel({
  callbackURL = "/workspaces",
  asDialog = false,
  className,
}: SignInPanelProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogleSignIn() {
    setLoading(true);
    setError(null);
    try {
      const { error: signInError } = await authClient.signIn.social({
        provider: "google",
        callbackURL,
      });

      if (signInError) {
        setError("Couldn't sign in right now. Try again");
        setLoading(false);
      }
    } catch {
      setError("Couldn't sign in right now. Try again");
      setLoading(false);
    }
  }

  return (
    <div className={cn("relative p-7 sm:p-8", className)}>
      <div className="flex items-center justify-between">
        <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
          S
        </span>

        {asDialog && (
          <DialogClose
            data-slot="dialog-close"
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                className="-mr-1.5 text-muted-foreground hover:text-foreground"
              />
            }
          >
            <X className="size-4" />
            <span className="sr-only">Close</span>
          </DialogClose>
        )}
      </div>

      <div className="mt-8 space-y-1.5">
        {asDialog ? (
          <>
            <DialogTitle className="text-[22px] leading-tight font-medium tracking-[-0.03em] text-foreground">
              Sign in to Syncora
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Collaborative docs for your team
            </DialogDescription>
          </>
        ) : (
          <>
            <h1 className="text-[22px] leading-tight font-medium tracking-[-0.03em] text-foreground">
              Sign in to Syncora
            </h1>
            <p className="text-sm text-muted-foreground">
              Collaborative docs for your team
            </p>
          </>
        )}
      </div>

      <div className="mt-8 space-y-3">
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-all hover:opacity-90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60"
        >
          {loading ? (
            <CircleNotch className="size-4 animate-spin" />
          ) : (
            <GoogleLogo className="size-4" weight="bold" />
          )}
          <span>Continue with Google</span>
        </button>

        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

interface AuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  callbackURL?: string;
}

export function AuthDialog({
  open,
  onOpenChange,
  callbackURL = "/workspaces",
}: AuthDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="gap-0 overflow-hidden rounded-3xl p-0 sm:max-w-[400px]"
      >
        <SignInPanel callbackURL={callbackURL} asDialog />
      </DialogContent>
    </Dialog>
  );
}

interface AuthModalContextValue {
  openAuthModal: () => void;
}

const AuthModalContext = createContext<AuthModalContextValue | null>(null);

export function AuthModalProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  const openAuthModal = useCallback(() => {
    setOpen(true);
  }, []);

  return (
    <AuthModalContext.Provider value={{ openAuthModal }}>
      {children}
      <AuthDialog open={open} onOpenChange={setOpen} />
    </AuthModalContext.Provider>
  );
}

export function useAuthModal() {
  return useContext(AuthModalContext);
}

interface AuthTriggerProps {
  children: ReactNode;
  className?: string;
}

export function AuthTrigger({ children, className }: AuthTriggerProps) {
  const modal = useAuthModal();

  return (
    <button
      type="button"
      onClick={() => modal?.openAuthModal()}
      className={className}
    >
      {children}
    </button>
  );
}
