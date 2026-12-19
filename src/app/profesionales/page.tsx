import type { Metadata } from 'next';
import Turno from './Turno';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Profesionales en San Luis',
  description:
    'Pedí un plomero, gasista, electricista u otro profesional en San Luis capital, La Punta, Juana Koslay y Potrero de los Funes.',
  openGraph: {
    title: 'Profesionales en San Luis | Reparaciones Simples del Hogar',
    description: 'Elegí el profesional que necesitás y coordinamos el turno por WhatsApp.',
  },
};

export default function ProfesionalesPage() {
  return (
    <section className={styles.page}>
      <div className={styles.header}>
        <div className={styles.badge}>📍 San Luis</div>
        <h1 className={styles.title}>
          Pedí un <span className={styles.orangeText}>profesional</span>
        </h1>
        <p className={styles.subtitle}>
          San Luis capital, La Punta, Juana Koslay y Potrero de los Funes.
        </p>
      </div>

      <Turno />

      <div id="planes" className={styles.card} style={{ marginTop: 32 }}>
        <h2 className={styles.planName}>¿Sos profesional?</h2>
        <p>
          Sumate sin cuota mensual. Te pasamos pedidos de la zona y, solo si hacés el trabajo,
          la comisión es del 10% de la mano de obra (no de los materiales).
        </p>
        <a
          href="https://wa.me/5492665066606?text=Hola%2C%20soy%20profesional%20y%20quiero%20sumarme."
          target="_blank"
          rel="noopener noreferrer"
          className={`${styles.button} ${styles.buttonOrange}`}
        >
          Quiero sumarme →
        </a>
      </div>
    </section>
  );
}
