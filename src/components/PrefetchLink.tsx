import { Link, LinkProps } from "react-router-dom";
import { forwardRef } from "react";
import { usePrefetch } from "@/hooks/usePrefetch";

interface PrefetchLinkProps extends LinkProps {
  prefetch?: boolean;
}

const PrefetchLink = forwardRef<HTMLAnchorElement, PrefetchLinkProps>(
  ({ to, prefetch = true, children, ...props }, ref) => {
    const { prefetchOnHover } = usePrefetch();
    const path = typeof to === "string" ? to : to.pathname || "";
    const hoverHandlers = prefetch ? prefetchOnHover(path) : {};

    return (
      <Link ref={ref} to={to} {...hoverHandlers} {...props}>
        {children}
      </Link>
    );
  }
);

PrefetchLink.displayName = "PrefetchLink";

export { PrefetchLink };
