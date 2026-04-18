import { ProfileCard } from './components/profile-card'
import { ThemeProvider } from './theme/provider'

export default function App() {
  return (
    <ThemeProvider>
      <ProfileCard />
    </ThemeProvider>
  )
}
