import type { ReactNode } from 'react'
import styles from './AuthPage.module.scss'
const brand = (
  <div className={styles.brand}>
    <img src="/echo.svg" alt="" width="38" />
    Echo
  </div>
)
const AuthLayout = (props: { children: ReactNode }) => {
  const { children } = props

  return (
    <main className={styles.page}>
      <aside className={styles.art}>
        {brand}
        <svg viewBox="0 0 480 360" fill="none" aria-hidden="true">
          <circle cx="238" cy="180" r="165" stroke="#dedafd" />
          <circle cx="238" cy="180" r="129" fill="#e3e0ff" />
          <g transform="rotate(-10 190 150)">
            <path
              d="M75 132Q75 67 140 67H247Q312 67 312 132V155Q312 220 247 220H154L97 250Q88 255 91 244L101 208Q75 194 75 155Z"
              fill="#6854e9"
            />
            <g fill="white">
              <circle cx="148" cy="144" r="11" />
              <circle cx="193" cy="144" r="11" />
              <circle cx="238" cy="144" r="11" />
            </g>
          </g>
          <g transform="rotate(10 311 225)">
            <path
              d="M218 222Q218 171 269 171H351Q402 171 402 222V240Q402 282 373 291L382 319L337 295H269Q218 295 218 244Z"
              fill="#cbc6fc"
              transform="translate(0 7)"
            />
            <path
              d="M218 222Q218 171 269 171H351Q402 171 402 222V240Q402 282 373 291L382 319L337 295H269Q218 295 218 244Z"
              fill="white"
            />
            <path
              d="M310 267 C298 255 268 238 277 217 C285 198 304 205 310 216 C323 194 355 207 343 234 Q337 247 310 267Z"
              fill="#fa815f"
            />
          </g>
          <path d="M357 57q3 27 27 28-24 2-27 28-3-26-27-28 24-1 27-28" fill="#f3b54e" />
          <path
            d="M66 74l-11-18m32 10 2-20M52 93l-20-4M181 288l-10 15m30-13 3 19"
            stroke="#8979fa"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </svg>
        <h2>Ближе с каждым словом</h2>
        <p>Личные чаты для тех, с кем хочется оставаться на связи.</p>
      </aside>
      <div className={styles.form}>
        {brand}
        {children}
      </div>
    </main>
  )
}

export default AuthLayout
