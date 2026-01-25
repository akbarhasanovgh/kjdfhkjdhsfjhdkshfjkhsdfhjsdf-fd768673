import { NavLink as RouterNavLink, NavLinkProps } from "react-router-dom";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { usePrefetch } from "@/hooks/usePrefetch";

interface NavLinkCompatProps extends Omit<NavLinkProps, "className"> {
  className?: string;
  activeClassName?: string;
  pendingClassName?: string;
  prefetch?: boolean;
}

const NavLink = forwardRef<HTMLAnchorElement, NavLinkCompatProps>(
  ({ className, activeClassName, pendingClassName, to, prefetch = true, ...props }, ref) => {
    const { prefetchOnHover } = usePrefetch();
    const path = typeof to === "string" ? to : to.pathname || "";
    const hoverHandlers = prefetch ? prefetchOnHover(path) : {};

    return (
      <RouterNavLink
        ref={ref}
        to={to}
        className={({ isActive, isPending }) =>
          cn(className, isActive && activeClassName, isPending && pendingClassName)
        }
        {...hoverHandlers}
        {...props}
      />
    );
  },
);

NavLink.displayName = "NavLink";

export { NavLink };
