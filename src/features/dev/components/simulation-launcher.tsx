import { useState } from 'react'
import { FlaskConical } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import type { Scenario } from '@/mocks/scenarios'
import { scenarioLabels } from '../scenario-labels'
import { SimulationPanel } from './mocks-page'

// Atalho para o avaliador trocar cenários sem sair da tela em que está.
// Só existe com os mocks ativos e fica fora das sessões automatizadas (Playwright).
export function SimulationLauncher() {
  const [scenario, setScenario] = useState<Scenario>(
    () => window.__kurioMocks?.getScenario() ?? 'default',
  )
  if (!window.__kurioMocks || navigator.webdriver) return null
  const active = scenario !== 'default'
  const label = scenarioLabels[scenario].label
  return (
    <Dialog>
      <DialogTrigger
        className={'simulation-launcher' + (active ? ' is-active' : '')}
        aria-label={active ? `Painel de simulação, cenário ${label}` : 'Painel de simulação'}
      >
        <FlaskConical size={18} aria-hidden="true" />
        <span>{active ? `Simulação: ${label}` : 'Simulação'}</span>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle className="text-xl font-semibold">Painel de simulação</DialogTitle>
        <DialogDescription className="mb-4 text-text-secondary">
          Troque o cenário da API, a latência e emita eventos em tempo real.
        </DialogDescription>
        <SimulationPanel onScenarioChange={setScenario} />
      </DialogContent>
    </Dialog>
  )
}
