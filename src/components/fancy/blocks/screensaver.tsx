// Fancy Components - https://www.fancycomponents.dev by Daniel Petho
"use client"

import React, { useEffect, useRef } from "react"
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
} from "motion/react"

import { cn } from "@/lib/utils"
import { spring } from "@/lib/springs"
import { useDimensions } from "@/hooks/use-dimensions"

type ScreensaverProps = {
  children: React.ReactNode
  containerRef: React.RefObject<HTMLElement | null>
  speed?: number // px per 60hz frame, scaled by real frame time
  startPosition?: { x: number; y: number } // x,y as percentages (0-100)
  startAngle?: number // in degrees
  drag?: boolean
  paused?: boolean
  label?: React.ReactNode
  onTap?: () => void
  className?: string
}

const FRAME_MS = 1000 / 60
const MIN_THROW_VELOCITY = 100 // px/s
const TAP_SLOP = 6 // px a press may travel and still count as a tap
const LABEL_GAP = 8 // px between child and label
const LABEL_EDGE = 8 // px kept free between label and container edges

const DRAG_SCALE = 1.08
const DRAG_TILT = -3 // degrees
const PRESS_SCALE = 0.97

// pressed dips in on the fast tier and releases on the element's moderate one (ff press: in fast, out slower); dragging outranks it, so a press that turns into a drag lifts instead
const DRAG_VARIANTS = {
  rest: { scale: 1, rotate: 0, zIndex: 0 },
  pressed: { scale: PRESS_SCALE, rotate: 0, zIndex: 0, transition: spring.fast },
  dragging: { scale: DRAG_SCALE, rotate: DRAG_TILT, zIndex: 20 },
}

const LABEL_VARIANTS = {
  rest: { opacity: 0, transition: spring.fast.exit },
  dragging: { opacity: 1, transition: spring.fast },
}

// bounces its child around containerRef like the old dvd screensaver: x/y motion values step every frame and reflect at the walls, steps scale with frame time so 120hz screens don't run double speed, frozen under os reduced motion or while paused; with drag the child can be picked up (lifts and tilts, loop paused, label fades in) and on release bounces on from there, in the throw direction if thrown; with onTap the child dips while pressed so a tap visibly lands, and onTap fires only for a press released within TAP_SLOP of where it started (so a drag never opens anything), and stays out of the tab order since a moving target can't be focused sensibly.
const Screensaver: React.FC<ScreensaverProps> = ({
  children,
  speed = 3,
  startPosition = { x: 0, y: 0 },
  startAngle = 45,
  drag = false,
  paused = false,
  label,
  onTap,
  containerRef,
  className,
}) => {
  const elementRef = useRef<HTMLDivElement>(null)
  const pressPoint = useRef({ x: 0, y: 0 })
  const labelRef = useRef<HTMLDivElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const labelX = useMotionValue(0)
  const labelY = useMotionValue(0)
  const angle = useRef((startAngle * Math.PI) / 180)
  const dragging = useRef(false)
  const reduceMotion = useReducedMotion()
  const seeded = useRef(false)

  const containerDimensions = useDimensions(containerRef)
  const elementDimensions = useDimensions(elementRef)

  // the lifted child is scaled and tilted, so the drag stops this far from each wall, otherwise the container clips its corners
  const tilt = (Math.abs(DRAG_TILT) * Math.PI) / 180
  const insetX = Math.ceil((DRAG_SCALE * (elementDimensions.width * Math.cos(tilt) + elementDimensions.height * Math.sin(tilt)) - elementDimensions.width) / 2)
  const insetY = Math.ceil((DRAG_SCALE * (elementDimensions.height * Math.cos(tilt) + elementDimensions.width * Math.sin(tilt)) - elementDimensions.height) / 2)
  const constraints = {
    left: insetX,
    top: insetY,
    right: containerDimensions.width - elementDimensions.width - insetX,
    bottom: containerDimensions.height - elementDimensions.height - insetY,
  }

  // seeds the start spot once both boxes are measured; later resizes only pull the element back inside instead of resetting it
  useEffect(() => {
    if (!containerDimensions.width || !elementDimensions.width) return
    const maxX = containerDimensions.width - elementDimensions.width
    const maxY = containerDimensions.height - elementDimensions.height
    if (!seeded.current) {
      seeded.current = true
      x.set((startPosition.x / 100) * maxX)
      y.set((startPosition.y / 100) * maxY)
      return
    }
    x.set(Math.max(0, Math.min(x.get(), maxX)))
    y.set(Math.max(0, Math.min(y.get(), maxY)))
  }, [containerDimensions, elementDimensions, startPosition.x, startPosition.y, x, y])

  useAnimationFrame((_, delta) => {
    if (reduceMotion || paused || dragging.current) return

    const velocity = speed * (delta / FRAME_MS)
    const dx = Math.cos(angle.current) * velocity
    const dy = Math.sin(angle.current) * velocity

    let newX = x.get() + dx
    let newY = y.get() + dy

    // Check for collisions with container boundaries
    if (
      newX <= 0 ||
      newX + elementDimensions.width >= containerDimensions.width
    ) {
      angle.current = Math.PI - angle.current
      newX = Math.max(
        0,
        Math.min(newX, containerDimensions.width - elementDimensions.width)
      )
    }
    if (
      newY <= 0 ||
      newY + elementDimensions.height >= containerDimensions.height
    ) {
      angle.current = -angle.current
      newY = Math.max(
        0,
        Math.min(newY, containerDimensions.height - elementDimensions.height)
      )
    }

    x.set(newX)
    y.set(newY)
  })

  // keeps the label inside the container while dragging: placed in container space (where the lifted child is scaled by DRAG_SCALE around its center) centered above the child, pushed in at the side and top edges (sliding onto the child near the top), then mapped back to the child's local space; follows the drag without jumping, measured live so a locale switch can't leave stale sizes.
  useAnimationFrame(() => {
    if (!dragging.current || !labelRef.current) return

    const { offsetWidth, offsetHeight } = labelRef.current
    const centerX = x.get() + elementDimensions.width / 2
    const centerY = y.get() + elementDimensions.height / 2
    const width = offsetWidth * DRAG_SCALE
    const height = offsetHeight * DRAG_SCALE
    const left = Math.max(LABEL_EDGE, Math.min(centerX - width / 2, containerDimensions.width - width - LABEL_EDGE))
    const top = Math.max(LABEL_EDGE, centerY - (elementDimensions.height * DRAG_SCALE) / 2 - LABEL_GAP - height)

    labelX.set((left - centerX) / DRAG_SCALE + elementDimensions.width / 2)
    labelY.set((top - centerY) / DRAG_SCALE + elementDimensions.height / 2)
  })

  return (
    <motion.div
      ref={elementRef}
      drag={drag}
      dragConstraints={constraints}
      dragElastic={0}
      dragMomentum={false}
      variants={DRAG_VARIANTS}
      initial="rest"
      animate="rest"
      whileTap={onTap ? "pressed" : undefined}
      whileDrag="dragging"
      transition={spring.moderate}
      tabIndex={onTap ? -1 : undefined}
      onTapStart={(_, { point }) => { pressPoint.current = point }}
      onTap={onTap ? (_, { point }) => {
        if (Math.hypot(point.x - pressPoint.current.x, point.y - pressPoint.current.y) < TAP_SLOP) onTap()
      } : undefined}
      onDragStart={() => { dragging.current = true }}
      onDragEnd={(_, { velocity }) => {
        dragging.current = false
        if (Math.hypot(velocity.x, velocity.y) > MIN_THROW_VELOCITY) {
          angle.current = Math.atan2(velocity.y, velocity.x)
        }
      }}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        x,
        y,
      }}
      className={cn("transform will-change-transform", drag && "cursor-grab active:cursor-grabbing", onTap && "cursor-pointer", className)}
    >
      {children}
      {label && (
        <motion.div
          ref={labelRef}
          aria-hidden="true"
          variants={LABEL_VARIANTS}
          style={{ position: "absolute", top: 0, left: 0, x: labelX, y: labelY }}
          className="pointer-events-none w-max max-w-56 rounded-lg bg-foreground px-2.5 py-1.5 text-center text-xs text-background"
        >
          {label}
        </motion.div>
      )}
    </motion.div>
  )
}

export default Screensaver
