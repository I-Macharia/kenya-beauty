// ui/button.jsx
import React from 'react'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

const cn = (...c) => twMerge(clsx(c))

export const Button = React.forwardRef(({ className, variant = 'default', size = 'default', children, ...props }, ref) => {
  const base = 'inline-flex items-center justify-center font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-50 btn-press'
  const variants = {
    default:  'bg-primary text-primary-foreground hover:bg-primary/90',
    outline:  'border border-border bg-transparent hover:bg-secondary text-foreground',
    ghost:    'hover:bg-secondary text-foreground',
    link:     'underline-offset-4 hover:underline text-primary p-0 h-auto',
    secondary:'bg-secondary text-secondary-foreground hover:bg-secondary/80',
    destructive:'bg-red-500 text-white hover:bg-red-600',
  }
  const sizes = {
    default: 'h-10 px-5 py-2 text-sm rounded-sm',
    sm:      'h-8 px-3 text-xs rounded-sm',
    lg:      'h-12 px-8 text-base rounded-sm',
    icon:    'h-9 w-9 rounded-sm',
  }
  return <button ref={ref} className={cn(base, variants[variant], sizes[size], className)} {...props}>{children}</button>
})
Button.displayName = 'Button'

export const Input = React.forwardRef(({ className, ...props }, ref) => (
  <input ref={ref} className={cn('flex h-10 w-full rounded-sm border border-border bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:opacity-50', className)} {...props} />
))
Input.displayName = 'Input'

export const Textarea = React.forwardRef(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn('flex w-full rounded-sm border border-border bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:opacity-50 min-h-[80px]', className)} {...props} />
))
Textarea.displayName = 'Textarea'

export const Label = React.forwardRef(({ className, ...props }, ref) => (
  <label ref={ref} className={cn('text-sm font-medium leading-none peer-disabled:opacity-70', className)} {...props} />
))
Label.displayName = 'Label'

export const Badge = ({ className, variant = 'default', ...props }) => {
  const variants = {
    default:  'bg-primary text-primary-foreground',
    secondary:'bg-secondary text-secondary-foreground',
    outline:  'border border-border text-foreground',
    success:  'bg-green-100 text-green-800',
    warning:  'bg-yellow-100 text-yellow-800',
    danger:   'bg-red-100 text-red-800',
  }
  return <span className={cn('inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium', variants[variant], className)} {...props} />
}

export const Separator = ({ className, orientation = 'horizontal', ...props }) => (
  <div className={cn('bg-border', orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px', className)} {...props} />
)

export const Skeleton = ({ className, ...props }) => (
  <div className={cn('animate-pulse rounded-sm bg-muted', className)} {...props} />
)

// Card
export const Card = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('rounded-sm border border-border/50 bg-card', className)} {...props} />
))
Card.displayName = 'Card'

export const CardHeader = ({ className, ...props }) => <div className={cn('p-6 pb-3', className)} {...props} />
export const CardTitle  = ({ className, ...props }) => <h3 className={cn('text-lg font-semibold', className)} {...props} />
export const CardContent= ({ className, ...props }) => <div className={cn('p-6 pt-0', className)} {...props} />

// Scroll Area
export const ScrollArea = ({ className, children, ...props }) => (
  <div className={cn('relative overflow-auto', className)} {...props}>{children}</div>
)

// Sheet (Drawer/Slide-over)
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'

export const Sheet       = DialogPrimitive.Root
export const SheetTrigger = DialogPrimitive.Trigger
export const SheetClose   = DialogPrimitive.Close

export const SheetContent = React.forwardRef(({ side = 'right', className, children, ...props }, ref) => {
  const positions = {
    right:  'inset-y-0 right-0 h-full w-full sm:max-w-sm data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right',
    left:   'inset-y-0 left-0 h-full w-full sm:max-w-sm data-[state=open]:animate-in data-[state=open]:slide-in-from-left data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left',
    bottom: 'inset-x-0 bottom-0 data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom',
  }
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
      <DialogPrimitive.Content
        ref={ref}
        className={cn('fixed z-50 bg-background shadow-xl flex flex-col duration-300', positions[side], className)}
        {...props}
      >
        {children}
        <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-none">
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
})
SheetContent.displayName = 'SheetContent'

export const SheetHeader  = ({ className, ...props }) => <div className={cn('flex flex-col space-y-1.5 p-6 pb-4', className)} {...props} />
export const SheetTitle   = React.forwardRef((props, ref) => <DialogPrimitive.Title ref={ref} className={cn('font-heading text-xl font-medium', props.className)} {...props} />)
export const SheetFooter  = ({ className, ...props }) => <div className={cn('flex flex-col gap-2 p-6 pt-0', className)} {...props} />

// Dialog (Modal)
export const Dialog       = DialogPrimitive.Root
export const DialogTrigger= DialogPrimitive.Trigger
export const DialogClose  = DialogPrimitive.Close

export const DialogContent = React.forwardRef(({ className, children, ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
    <DialogPrimitive.Content
      ref={ref}
      className={cn('fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-card rounded-sm shadow-xl border border-border p-6 duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95', className)}
      {...props}
    >
      {children}
      <DialogPrimitive.Close className="absolute right-4 top-4 opacity-70 hover:opacity-100">
        <X className="h-4 w-4" />
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
))
DialogContent.displayName = 'DialogContent'

export const DialogHeader  = ({ className, ...props }) => <div className={cn('mb-4', className)} {...props} />
export const DialogTitle   = React.forwardRef((props, ref) => <DialogPrimitive.Title ref={ref} className={cn('font-heading text-xl font-medium', props.className)} {...props} />)

// Dropdown Menu
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'

export const DropdownMenu          = DropdownMenuPrimitive.Root
export const DropdownMenuTrigger   = DropdownMenuPrimitive.Trigger
export const DropdownMenuSeparator = DropdownMenuPrimitive.Separator

export const DropdownMenuContent = React.forwardRef(({ className, sideOffset = 4, align = 'end', ...props }, ref) => (
  <DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      align={align}
      className={cn('z-50 min-w-[160px] overflow-hidden rounded-sm border border-border bg-card p-1 shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95', className)}
      {...props}
    />
  </DropdownMenuPrimitive.Portal>
))
DropdownMenuContent.displayName = 'DropdownMenuContent'

export const DropdownMenuItem = React.forwardRef(({ className, inset, ...props }, ref) => (
  <DropdownMenuPrimitive.Item
    ref={ref}
    className={cn('relative flex cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-secondary focus:bg-secondary data-[disabled]:pointer-events-none data-[disabled]:opacity-50', inset && 'pl-8', className)}
    {...props}
  />
))
DropdownMenuItem.displayName = 'DropdownMenuItem'

// Select
import * as SelectPrimitive from '@radix-ui/react-select'
import { ChevronDown } from 'lucide-react'

export const Select        = SelectPrimitive.Root
export const SelectValue   = SelectPrimitive.Value
export const SelectGroup   = SelectPrimitive.Group

export const SelectTrigger = React.forwardRef(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    className={cn('flex h-10 w-full items-center justify-between rounded-sm border border-border bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50', className)}
    {...props}
  >
    {children}
    <SelectPrimitive.Icon asChild><ChevronDown className="h-4 w-4 opacity-50" /></SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
))
SelectTrigger.displayName = 'SelectTrigger'

export const SelectContent = React.forwardRef(({ className, children, position = 'popper', ...props }, ref) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref}
      className={cn('relative z-50 min-w-[8rem] overflow-hidden rounded-sm border border-border bg-card shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0', position === 'popper' && 'data-[side=bottom]:translate-y-1', className)}
      position={position}
      {...props}
    >
      <SelectPrimitive.Viewport className="p-1">{children}</SelectPrimitive.Viewport>
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
))
SelectContent.displayName = 'SelectContent'

export const SelectItem = React.forwardRef(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn('relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-secondary data-[disabled]:opacity-50', className)}
    {...props}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <span className="h-2 w-2 block rounded-full bg-primary" />
      </SelectPrimitive.ItemIndicator>
    </span>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
))
SelectItem.displayName = 'SelectItem'

// Radio Group
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'

export const RadioGroup = React.forwardRef(({ className, ...props }, ref) => (
  <RadioGroupPrimitive.Root ref={ref} className={cn('grid gap-2', className)} {...props} />
))
RadioGroup.displayName = 'RadioGroup'

export const RadioGroupItem = React.forwardRef(({ className, ...props }, ref) => (
  <RadioGroupPrimitive.Item
    ref={ref}
    className={cn('aspect-square h-4 w-4 rounded-full border border-primary text-primary ring-offset-background focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50', className)}
    {...props}
  >
    <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
      <span className="h-2.5 w-2.5 rounded-full bg-primary block" />
    </RadioGroupPrimitive.Indicator>
  </RadioGroupPrimitive.Item>
))
RadioGroupItem.displayName = 'RadioGroupItem'
