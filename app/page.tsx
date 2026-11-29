import { AppShell } from '@/components/cafe/app-shell'
import { OnboardingGate } from '@/components/cafe/onboarding-gate'
import { StoreProvider } from '@/lib/store'

export default function Page() {
  return (
    <OnboardingGate>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </OnboardingGate>
  )
}
