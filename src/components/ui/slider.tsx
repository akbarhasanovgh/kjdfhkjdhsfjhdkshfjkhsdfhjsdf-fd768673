import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const sliderVariants = cva("relative flex w-full touch-none select-none items-center", {
  variants: {
    variant: {
      default: "",
      bauhaus: "",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

const trackVariants = cva("relative w-full grow overflow-hidden", {
  variants: {
    variant: {
      default: "h-2 rounded-full bg-secondary",
      bauhaus: "h-3 bg-secondary border-2 border-foreground",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

const rangeVariants = cva("absolute h-full", {
  variants: {
    variant: {
      default: "bg-primary",
      bauhaus: "bg-foreground",
    },
    color: {
      default: "",
      coral: "bg-coral",
      blue: "bg-blue-brand",
      yellow: "bg-yellow-brand",
      green: "bg-green-brand",
      pink: "bg-pink-brand",
    },
  },
  defaultVariants: {
    variant: "default",
    color: "default",
  },
});

const thumbVariants = cva(
  "block ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "h-5 w-5 rounded-full border-2 border-primary bg-background",
        bauhaus: "h-6 w-6 bg-foreground border-2 border-foreground hover:bg-coral hover:border-coral cursor-grab active:cursor-grabbing",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

interface SliderProps
  extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>,
    VariantProps<typeof sliderVariants> {
  color?: "default" | "coral" | "blue" | "yellow" | "green" | "pink";
  showValue?: boolean;
}

const Slider = React.forwardRef<React.ElementRef<typeof SliderPrimitive.Root>, SliderProps>(
  ({ className, variant = "default", color = "default", showValue = false, ...props }, ref) => {
    const [localValue, setLocalValue] = React.useState(props.value || props.defaultValue || [0]);

    const handleValueChange = (value: number[]) => {
      setLocalValue(value);
      props.onValueChange?.(value);
    };

    return (
      <div className="relative w-full">
        <SliderPrimitive.Root
          ref={ref}
          className={cn(sliderVariants({ variant }), className)}
          onValueChange={handleValueChange}
          {...props}
        >
          <SliderPrimitive.Track className={cn(trackVariants({ variant }))}>
            <SliderPrimitive.Range className={cn(rangeVariants({ variant, color }))} />
          </SliderPrimitive.Track>
          <SliderPrimitive.Thumb className={cn(thumbVariants({ variant }))} />
        </SliderPrimitive.Root>
        
        {/* Bauhaus value display */}
        {showValue && variant === "bauhaus" && (
          <div className="absolute -top-8 left-1/2 -translate-x-1/2">
            <div className={cn(
              "px-2 py-1 bg-foreground text-background text-xs font-black",
              "border-2 border-foreground"
            )}>
              {localValue[0]}
            </div>
          </div>
        )}
      </div>
    );
  }
);
Slider.displayName = SliderPrimitive.Root.displayName;

// Bauhaus Range Slider with labels
interface BauhausSliderProps extends SliderProps {
  label?: string;
  minLabel?: string;
  maxLabel?: string;
}

const BauhausSlider = React.forwardRef<React.ElementRef<typeof SliderPrimitive.Root>, BauhausSliderProps>(
  ({ label, minLabel, maxLabel, color = "coral", className, ...props }, ref) => {
    const [value, setValue] = React.useState(props.value || props.defaultValue || [50]);

    const handleValueChange = (newValue: number[]) => {
      setValue(newValue);
      props.onValueChange?.(newValue);
    };

    const colorClasses: Record<string, string> = {
      coral: "bg-coral",
      blue: "bg-blue-brand",
      yellow: "bg-yellow-brand",
      green: "bg-green-brand",
      pink: "bg-pink-brand",
      default: "bg-foreground",
    };

    return (
      <div className={cn("space-y-3", className)}>
        {/* Label with value */}
        {label && (
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wide text-muted-foreground">
              {label}
            </span>
            <div className={cn(
              "px-2 py-0.5 text-xs font-black text-white",
              colorClasses[color]
            )}>
              {value[0]}
            </div>
          </div>
        )}
        
        {/* Slider track */}
        <SliderPrimitive.Root
          ref={ref}
          className="relative flex w-full touch-none select-none items-center py-2"
          onValueChange={handleValueChange}
          value={value}
          {...props}
        >
          <SliderPrimitive.Track className="relative h-3 w-full grow overflow-hidden bg-secondary border-2 border-foreground">
            <SliderPrimitive.Range className={cn("absolute h-full", colorClasses[color])} />
          </SliderPrimitive.Track>
          
          {/* Bauhaus geometric thumb */}
          <SliderPrimitive.Thumb className={cn(
            "block h-7 w-7 cursor-grab active:cursor-grabbing",
            "bg-foreground border-2 border-foreground",
            "transition-all duration-150",
            "hover:scale-110 active:scale-95",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            "relative group"
          )}>
            {/* Inner geometric decoration */}
            <div className={cn(
              "absolute inset-1 opacity-0 group-hover:opacity-100 transition-opacity",
              colorClasses[color]
            )} />
          </SliderPrimitive.Thumb>
        </SliderPrimitive.Root>
        
        {/* Min/Max labels */}
        {(minLabel || maxLabel) && (
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
              {minLabel}
            </span>
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
              {maxLabel}
            </span>
          </div>
        )}
      </div>
    );
  }
);
BauhausSlider.displayName = "BauhausSlider";

// Multi-thumb Bauhaus slider
interface BauhausRangeSliderProps extends Omit<SliderProps, "value" | "defaultValue" | "onValueChange"> {
  label?: string;
  value?: [number, number];
  defaultValue?: [number, number];
  onValueChange?: (value: [number, number]) => void;
}

const BauhausRangeSlider = React.forwardRef<React.ElementRef<typeof SliderPrimitive.Root>, BauhausRangeSliderProps>(
  ({ label, color = "blue", className, value, defaultValue = [25, 75], onValueChange, ...props }, ref) => {
    const [localValue, setLocalValue] = React.useState<[number, number]>(value || defaultValue);

    React.useEffect(() => {
      if (value) setLocalValue(value);
    }, [value]);

    const handleValueChange = (newValue: number[]) => {
      const typedValue = newValue as [number, number];
      setLocalValue(typedValue);
      onValueChange?.(typedValue);
    };

    const colorClasses: Record<string, string> = {
      coral: "bg-coral",
      blue: "bg-blue-brand",
      yellow: "bg-yellow-brand",
      green: "bg-green-brand",
      pink: "bg-pink-brand",
      default: "bg-foreground",
    };

    return (
      <div className={cn("space-y-3", className)}>
        {/* Label with range values */}
        {label && (
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wide text-muted-foreground">
              {label}
            </span>
            <div className="flex items-center gap-2">
              <div className="px-2 py-0.5 text-xs font-black bg-secondary border border-foreground">
                {localValue[0]}
              </div>
              <span className="text-muted-foreground">—</span>
              <div className={cn(
                "px-2 py-0.5 text-xs font-black text-white",
                colorClasses[color]
              )}>
                {localValue[1]}
              </div>
            </div>
          </div>
        )}
        
        <SliderPrimitive.Root
          ref={ref}
          className="relative flex w-full touch-none select-none items-center py-2"
          onValueChange={handleValueChange}
          value={localValue}
          {...props}
        >
          <SliderPrimitive.Track className="relative h-3 w-full grow overflow-hidden bg-secondary border-2 border-foreground">
            <SliderPrimitive.Range className={cn("absolute h-full", colorClasses[color])} />
          </SliderPrimitive.Track>
          
          {/* First thumb - square */}
          <SliderPrimitive.Thumb className={cn(
            "block h-6 w-6 cursor-grab active:cursor-grabbing",
            "bg-background border-2 border-foreground",
            "transition-all duration-150",
            "hover:scale-110 active:scale-95",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          )} />
          
          {/* Second thumb - filled */}
          <SliderPrimitive.Thumb className={cn(
            "block h-6 w-6 cursor-grab active:cursor-grabbing",
            "bg-foreground border-2 border-foreground",
            "transition-all duration-150",
            "hover:scale-110 active:scale-95",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          )} />
        </SliderPrimitive.Root>
      </div>
    );
  }
);
BauhausRangeSlider.displayName = "BauhausRangeSlider";

export { Slider, BauhausSlider, BauhausRangeSlider };
