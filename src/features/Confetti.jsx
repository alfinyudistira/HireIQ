import { motion } from "framer-motion";

export function Confetti() {
  const pieces = Array.from({length: 30}, (_, i) => ({
    id: i, x: Math.random() * 100, delay: Math.random() * 0.5,
    color: ["#C8A97E","#74C476","#6BAED6","#9B8EC4","#E8835A"][Math.floor(Math.random()*5)]
  }));
  return (
    <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 9998 }}>
      {pieces.map(p => (
        <motion.div key={p.id}
          initial={{ y: -20, x: `${p.x}vw`, opacity: 1, rotate: 0 }}
          animate={{ y: "110vh", opacity: 0, rotate: 720 }}
          transition={{ duration: 2.5, delay: p.delay, ease: "easeIn" }}
          style={{ position: "absolute", width: 8, height: 8, borderRadius: 2, background: p.color }}
        />
      ))}
    </div>
  );
}
