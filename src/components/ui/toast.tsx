import { Toast as ToastPrimitive } from "@base-ui/react/toast"
import { CircleAlertIcon, CircleCheckIcon, XIcon } from "lucide-react"
import { cn } from "cn"
import { buttonVariants } from "@/components/ui/button"

const toast = ToastPrimitive.createToastManager()

function Toaster({
  timeout = 4000,
  limit = 3,
}: {
  timeout?: number
  limit?: number
}) {
  return (
    <ToastPrimitive.Provider toastManager={toast} timeout={timeout} limit={limit}>
      <ToastPrimitive.Portal>
        <ToastPrimitive.Viewport
          data-slot="toast-viewport"
          aria-label="Notifications"
          className="pointer-events-none fixed right-4 bottom-4 left-4 z-50 flex flex-col gap-2 outline-none sm:left-auto sm:w-88"
        >
          <ToastList />
        </ToastPrimitive.Viewport>
      </ToastPrimitive.Portal>
    </ToastPrimitive.Provider>
  )
}

function ToastList() {
  const { toasts } = ToastPrimitive.useToastManager()

  return (
    <>
      {toasts.map((item) => (
        <ToastPrimitive.Root
          key={item.id}
          toast={item}
          data-slot="toast"
          className={cn(
            "pointer-events-auto flex items-start gap-2.5 rounded-xl bg-popover p-3.5 text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-none transition-[transform,opacity] duration-200 select-none data-ending-style:translate-y-2 data-ending-style:opacity-0 data-limited:hidden data-starting-style:translate-y-2 data-starting-style:opacity-0",
            item.type === "error" && "ring-destructive/30 dark:ring-destructive/40"
          )}
        >
          {item.type === "success" && (
            <CircleCheckIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-foreground"
            />
          )}
          {item.type === "error" && (
            <CircleAlertIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-destructive"
            />
          )}
          <ToastPrimitive.Content className="flex min-w-0 flex-1 flex-col gap-1">
            {item.title && (
              <ToastPrimitive.Title
                className={cn(
                  "leading-snug font-medium",
                  item.type === "error" && "text-destructive"
                )}
              />
            )}
            {item.description && (
              <ToastPrimitive.Description className="text-xs leading-relaxed text-muted-foreground" />
            )}
            {item.actionProps && (
              <div className="pt-1">
                <ToastPrimitive.Action
                  className={buttonVariants({ variant: "outline", size: "xs" })}
                />
              </div>
            )}
          </ToastPrimitive.Content>
          <ToastPrimitive.Close
            aria-label="Close notification"
            className={cn(
              buttonVariants({ variant: "ghost", size: "icon-xs" }),
              "-mt-0.5 -mr-1 shrink-0 text-muted-foreground hover:text-foreground"
            )}
          >
            <XIcon aria-hidden="true" />
          </ToastPrimitive.Close>
        </ToastPrimitive.Root>
      ))}
    </>
  )
}

export { toast, Toaster }
