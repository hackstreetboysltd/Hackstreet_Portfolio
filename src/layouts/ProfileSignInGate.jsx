import { useNavigate } from 'react-router-dom'
import AuthModal from '../components/AuthModal'
import AuthSigningStub from '../components/AuthSigningStub'
import { useSession } from '../context/SessionContext'
import Profile from '../pages/Profile'

export default function ProfileSignInGate() {
  const { signedIn, loading } = useSession()
  const navigate = useNavigate()

  if (loading) {
    return <AuthSigningStub status="Loading…" />
  }

  if (!signedIn) {
    return (
      <AuthModal nextPath="/profile" onBack={() => navigate('/products')} />
    )
  }

  return <Profile />
}