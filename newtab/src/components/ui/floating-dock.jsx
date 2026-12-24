/**
 * Note: Use position fixed according to your needs
 * Desktop navbar is better positioned at the bottom
 * Mobile navbar is better positioned at bottom right.
 **/

import { cn } from "../../../lib/utils";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";

import { useRef, useState } from "react";

export const FloatingDock = ({
  items = [],
  desktopClassName,
  mobileClassName,
  onEdit,
  isClove = false,
  isOmen = false,
  isLight = false,
}) => {
  return (
    <>
      <FloatingDockDesktop items={items} className={desktopClassName} onEdit={onEdit} isClove={isClove} isOmen={isOmen} isLight={isLight} />
      <FloatingDockMobile items={items} className={mobileClassName} onEdit={onEdit} isClove={isClove} isOmen={isOmen} isLight={isLight} />
    </>
  );
};

const FloatingDockMobile = ({
  items = [],
  className,
  onEdit,
}) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={cn("relative block md:hidden", className)}>
      <AnimatePresence>
        {open && (
          <motion.div
            layoutId="nav"
            className="absolute inset-x-0 bottom-full mb-2 flex flex-col gap-2">
            {items.map((item, idx) => (
              <motion.div
                key={item.id || item.href || item.title}
                initial={{ opacity: 0, y: 10 }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={{
                  opacity: 0,
                  y: 10,
                  transition: {
                    delay: idx * 0.05,
                  },
                }}
                transition={{ delay: (items.length - 1 - idx) * 0.05 }}>
                <a
                  href={item.href}
                  className="flex h-10 w-10 items-center justify-center rounded-full transition-colors">
                  <div className="h-4 w-4">{item.icon}</div>
                </a>
              </motion.div>
            ))}
            {onEdit && (
              <motion.div
                key="__edit-dock"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onEdit();
                  }}
                  aria-label="Edit Quick Dock"
                  title="Edit Quick Dock"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/80 hover:text-white transition-colors">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 3.487a2.1 2.1 0 1 1 2.97 2.97L7.5 18.79l-4 1 1-4L16.862 3.487Z" />
                  </svg>
                </button>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <button
        onClick={() => setOpen(!open)}
        aria-label="Toggle dock"
        className="flex h-10 w-10 items-center justify-center rounded-full transition-colors">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 text-neutral-500 dark:text-neutral-400">
          <path fillRule="evenodd" d="M3.75 6.75a.75.75 0 0 1 .75-.75h15a.75.75 0 0 1 0 1.5H4.5a.75.75 0 0 1-.75-.75Zm0 5.25a.75.75 0 0 1 .75-.75h15a.75.75 0 0 1 0 1.5H4.5a.75.75 0 0 1-.75-.75Zm.75 4.5a.75.75 0 0 0 0 1.5h15a.75.75 0 0 0 0-1.5H4.5Z" clipRule="evenodd" />
        </svg>
      </button>
    </div>
  );
};

const FloatingDockDesktop = ({
  items = [],
  className,
  onEdit,
  isClove = false,
  isOmen = false,
  isLight = false,
}) => {
  let mouseX = useMotionValue(Infinity);
  return (
    <motion.div
      onMouseMove={(e) => mouseX.set(e.pageX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      className={cn(
        "flex h-16 items-end gap-3 rounded-xl bg-neutral-800/40 px-4 pb-3 backdrop-blur-sm border border-white/10 dark:bg-neutral-800/40",
        className
      )}>
      {items.map((item) => (
        <IconContainer mouseX={mouseX} key={item.id || item.href || item.title} isClove={isClove} isOmen={isOmen} isLight={isLight} {...item} />
      ))}
      {onEdit && (
        <>
          {items.length > 0 && (
            <div className={`w-px h-7 self-center mx-0.5 ${isClove ? 'bg-fuchsia-300/25' : isOmen ? 'bg-cyan-300/25' : isLight ? 'bg-zinc-900/15' : 'bg-white/15'}`} />
          )}
          <IconContainer
            mouseX={mouseX}
            title="Edit Quick Dock"
            onClick={onEdit}
            isClove={isClove}
            isOmen={isOmen}
            isLight={isLight}
            icon={
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={`w-full h-full ${isClove ? 'text-teal-200' : isOmen ? 'text-cyan-200' : isLight ? 'text-zinc-700' : 'text-white/80'}`}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 3.487a2.1 2.1 0 1 1 2.97 2.97L7.5 18.79l-4 1 1-4L16.862 3.487Z" />
              </svg>
            }
          />
        </>
      )}
    </motion.div>
  );
};

function IconContainer({
  mouseX,
  title,
  icon,
  href,
  onClick,
  isClove = false,
  isOmen = false,
  isLight = false,
}) {
  let ref = useRef(null);

  let distance = useTransform(mouseX, (val) => {
    let bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };

    return val - bounds.x - bounds.width / 2;
  });

  let widthTransform = useTransform(distance, [-150, 0, 150], [44, 72, 44]);
  let heightTransform = useTransform(distance, [-150, 0, 150], [44, 72, 44]);

  let widthTransformIcon = useTransform(distance, [-150, 0, 150], [22, 36, 22]);
  let heightTransformIcon = useTransform(distance, [-150, 0, 150], [22, 36, 22]);

  let width = useSpring(widthTransform, {
    mass: 0.1,
    stiffness: 150,
    damping: 12,
  });
  let height = useSpring(heightTransform, {
    mass: 0.1,
    stiffness: 150,
    damping: 12,
  });

  let widthIcon = useSpring(widthTransformIcon, {
    mass: 0.1,
    stiffness: 150,
    damping: 12,
  });
  let heightIcon = useSpring(heightTransformIcon, {
    mass: 0.1,
    stiffness: 150,
    damping: 12,
  });

  const [hovered, setHovered] = useState(false);

  const content = (
    <motion.div
      ref={ref}
      style={{ width, height }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative flex aspect-square items-center justify-center rounded-full transition-colors">
      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0, y: 10, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 2, x: "-50%" }}
            className={`absolute -top-8 left-1/2 w-fit rounded-md border px-2 py-0.5 text-xs whitespace-pre ${
              isClove
                ? 'border-fuchsia-300/35 bg-[#19092b]/95 text-fuchsia-100 shadow-[0_4px_14px_rgba(217,70,239,0.28)]'
                : isOmen
                ? 'border-cyan-300/35 bg-[#071124]/95 text-cyan-100 shadow-[0_4px_14px_rgba(34,211,238,0.24)]'
                : isLight
                ? 'border-zinc-900/15 bg-white/95 text-zinc-900 shadow-md'
                : 'border-white/20 bg-black/80 text-white'
            }`}>
            {title}
          </motion.div>
        )}
      </AnimatePresence>
      <motion.div
        style={{ width: widthIcon, height: heightIcon }}
        className="flex items-center justify-center">
        {icon}
      </motion.div>
    </motion.div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={title}
        className="cursor-pointer focus:outline-none">
        {content}
      </button>
    );
  }

  return <a href={href}>{content}</a>;
}
