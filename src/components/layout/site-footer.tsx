import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Facebook, Instagram, Linkedin, Twitter, Youtube } from 'lucide-react'
import { editorialNotice } from '@/lib/notices'

const benefits = [
  [
    'W',
    'Segurança da carteira',
    'Proteja sua carteira e colecione arte digital verificada com confiança.',
  ],
  [
    'C',
    'Criadores em destaque',
    'Conheça artistas, estúdios e comunidades que moldam a cultura digital na rede.',
  ],
  [
    'D',
    'Alertas de lançamentos',
    'Receba calendários de cunhagem, novidades de listas de acesso e análises do mercado.',
  ],
]
export function SiteFooter() {
  const [newsletterError, setNewsletterError] = useState('')
  return (
    <footer className="site-footer container-page">
      <div className="footer-benefits">
        {benefits.map(([letter, title, text]) => (
          <div key={letter}>
            <span className="medallion">{letter}</span>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
        <div className="newsletter">
          <h3>Antecipe-se ao próximo lançamento</h3>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              const input = e.currentTarget.elements.namedItem('email') as HTMLInputElement
              if (!input.value.trim()) return setNewsletterError('Informe seu e-mail.')
              if (!input.checkValidity()) return setNewsletterError('Informe um e-mail válido.')
              setNewsletterError('')
              editorialNotice()
            }}
          >
            <input
              name="email"
              aria-label="E-mail para novidades"
              type="email"
              placeholder="digite seu e-mail..."
              autoComplete="email"
              aria-invalid={Boolean(newsletterError)}
              aria-describedby={newsletterError ? 'newsletter-error' : undefined}
              onChange={() => newsletterError && setNewsletterError('')}
            />
            <button>Enviar</button>
          </form>
          {newsletterError && (
            <p className="form-error newsletter-error" id="newsletter-error" role="alert">
              {newsletterError}
            </p>
          )}
          <p>Receba lançamentos selecionados, histórias de criadores e novidades do mercado.</p>
        </div>
      </div>
      <div className="footer-contact">
        <b>KURIO</b>
        <span>
          Feito para colecionadores,
          <br /> criadores e cultura
        </span>
        <a href="mailto:contato@email.com">contato@email.com</a>
        <a href="tel:+551140028922">+55 11 4002 8922</a>
      </div>
      <div className="footer-links">
        <div>
          <h3>Meu perfil</h3>
          <Link to="/perfil">Meu perfil</Link>
          {['Minha coleção', 'Atividade', 'Estúdio do criador'].map((x) => (
            <button key={x} onClick={editorialNotice}>
              {x}
            </button>
          ))}
          <Link to="/perfil" search={{ section: 'favoritos' }}>
            Lista de interesse
          </Link>
        </div>
        <div>
          <h3>Central de ajuda</h3>
          {[
            'Central de ajuda',
            'Como comprar NFTs',
            'Carteira e segurança',
            'Política do mercado',
            'Denunciar item',
          ].map((x) => (
            <button key={x} onClick={editorialNotice}>
              {x}
            </button>
          ))}
        </div>
        <div>
          <h3>Coleções</h3>
          {['Arte digital', 'Fotografia', 'Música', 'Arte 3D', 'Utilidade'].map((x) => (
            <Link key={x} to="/" search={{ collections: [x] } as never}>
              {x}
            </Link>
          ))}
        </div>
        <div>
          <h3>Redes sociais</h3>
          <div className="social-links">
            {[
              [Facebook, 'Facebook', 'https://facebook.com'],
              [Instagram, 'Instagram', 'https://instagram.com'],
              [Twitter, 'X', 'https://x.com'],
              [Linkedin, 'LinkedIn', 'https://linkedin.com'],
              [Youtube, 'YouTube', 'https://youtube.com'],
            ].map(([Icon, name, href]) => {
              const Symbol = Icon as typeof Facebook
              return (
                <a
                  key={String(name)}
                  href={String(href)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={String(name)}
                >
                  <Symbol size={18} />
                </a>
              )
            })}
          </div>
          <h3 className="mt-6">Carteiras compatíveis</h3>
          <span className="wallet-brands">METAMASK · WALLETCONNECT · COINBASE</span>
        </div>
      </div>
      <p className="copyright">© 2026 Kurio. Propriedade digital para todos.</p>
    </footer>
  )
}
