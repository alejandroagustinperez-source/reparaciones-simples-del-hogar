import Link from 'next/link';
import styles from './Footer.module.css';

function FacebookIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" shapeRendering="geometricPrecision">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>
  );
}


export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <div className={styles.logo}>🔧 Reparaciones Simples del Hogar</div>
          <p className={styles.description}>
            Asistente con inteligencia artificial para ayudarte a resolver problemas comunes
            del hogar. Electricidad, plomería, gas y humedad, explicado paso a paso.
          </p>
          <div className={styles.social}>
            <a href="https://www.facebook.com/ReparacionesSimplesdelHogar/" target="_blank" rel="noopener noreferrer" className={styles.socialLink} aria-label="Facebook"><FacebookIcon /> Facebook</a>
          </div>
        </div>

        <div>
          <ul className={styles.links}>
            <li className={styles.linkTitle}>Páginas</li>
            <li><Link href="/" className={styles.link}>Inicio</Link></li>
            <li><a href="https://blog.reparacionessimplesdelhogar.com.ar" className={styles.link} target="_self">Blog</a></li>
            <li><Link href="/ebook" className={styles.link}>Ebook</Link></li>
            <li><Link href="/contacto" className={styles.link}>Contacto</Link></li>
            <li><Link href="/profesionales" className={styles.link}>Profesionales</Link></li>
          </ul>
        </div>

        <div>
          <ul className={styles.links}>
            <li className={styles.linkTitle}>Información</li>
            <li><Link href="/politica-de-privacidad" className={styles.link}>Política de Privacidad</Link></li>
          </ul>
        </div>
      </div>

      <div className={styles.bottom}>
        © 2025 Reparaciones Simples del Hogar. Todos los derechos reservados.
        {' · '}Sitio hecho por{' '}
        <a
          href="https://ap-cm.vercel.app/"
          target="_blank"
          rel="noopener"
          title="Diseño de páginas web en San Luis"
          className={styles.link}
        >
          AP Community Manager
        </a>
      </div>
    </footer>
  );
}
