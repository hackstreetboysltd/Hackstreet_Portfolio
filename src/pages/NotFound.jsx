import { Link } from 'react-router-dom'
import AuthSigningStub from '../components/AuthSigningStub'

export default function NotFound() {
  return (
    <AuthSigningStub
      eyebrow="Off the map"
      title="Page not found"
      lede="This URL is not part of Hackstreet’s catalog. Head back to products or home."
      status="Nothing to sign in here."
      footer={
        <p>
          <Link to="/">Home</Link>
          {' · '}
          <Link to="/products">Products</Link>
        </p>
      }
    />
  )
}