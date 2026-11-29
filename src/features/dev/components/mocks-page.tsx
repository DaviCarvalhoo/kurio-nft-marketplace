import { useState } from 'react'
import { scenarioNames, type Scenario } from '@/mocks/scenarios'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { queryClient } from '@/lib/query-client'
import { toast } from 'sonner'
import { errorMessage } from '@/lib/http'
import { scenarioLabels } from '../scenario-labels'

export function MocksPage() {
  if (!window.__kurioMocks)
    return (
      <>
        <h1>Simulação desativada</h1>
        <p>Ative VITE_ENABLE_MOCKS=true e reinicie a aplicação.</p>
      </>
    )
  return (
    <div className="max-w-2xl stack">
      <h1 className="mb-0">Painel de simulação</h1>
      <p className="text-text-secondary">
        Configure os cenários de rede, altere o banco e transmita eventos pelo Socket.IO.
      </p>
      <SimulationPanel />
    </div>
  )
}

export function SimulationPanel({ onScenarioChange }: { onScenarioChange?: (s: Scenario) => void }) {
  const [scenario, setScenario] = useState<Scenario>(
    window.__kurioMocks?.getScenario() ?? 'default',
  )
  const [connected, setConnected] = useState(true)
  if (!window.__kurioMocks) return null
  return (
    <div className="stack simulation-panel">
      <div className="field">
        <Label htmlFor="scenario">Cenário</Label>
        <Select
          value={scenario}
          onValueChange={(value) => {
            const next = value as Scenario
            window.__kurioMocks!.setScenario(next)
            setScenario(next)
            onScenarioChange?.(next)
            void queryClient.invalidateQueries()
            toast.success('Cenário: ' + scenarioLabels[next].label)
          }}
        >
          <SelectTrigger id="scenario" aria-describedby="scenario-help">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {scenarioNames.map((value) => (
              <SelectItem key={value} value={value}>
                {scenarioLabels[value].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-sm text-text-secondary" id="scenario-help">
          {scenarioLabels[scenario].description}
        </p>
      </div>
      <div className="field">
        <Label htmlFor="latency">Latência em ms (vazio restaura o cenário)</Label>
        <Input
          id="latency"
          type="number"
          min={0}
          max={60000}
          onChange={(event) =>
            window.__kurioMocks!.setLatency(
              event.target.value === '' ? null : Number(event.target.value),
            )
          }
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button
          variant="outline"
          onClick={() => {
            if (connected) window.__kurioMocks!.disconnectSocket()
            else window.__kurioMocks!.reconnectSocket()
            setConnected(!connected)
          }}
        >
          {connected ? 'Desconectar socket' : 'Reconectar socket'}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            void window.__kurioMocks!.reset()
          }}
        >
          Restaurar dados iniciais
        </Button>
      </div>
      <form
        className="panel stack"
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          try {
            window.__kurioMocks!.emit({
              type: 'nft.updated',
              resource: { type: 'nft', id: String(form.get('id')) },
              payload: {
                priceEth: String(form.get('price')),
                available: Number(form.get('available')),
              },
            })
            toast.success('Banco alterado e evento enviado pelo socket.')
          } catch (error) {
            toast.error(errorMessage(error))
          }
        }}
      >
        <h2>Atualizar NFT</h2>
        <div className="field">
          <Label htmlFor="event-nft">ID do NFT</Label>
          <Input id="event-nft" name="id" required defaultValue="nft-1" />
        </div>
        <div className="field">
          <Label htmlFor="event-price">Novo preço ETH</Label>
          <Input
            id="event-price"
            name="price"
            required
            defaultValue="2.75"
            inputMode="decimal"
            pattern="[0-9]+([.][0-9]{1,18})?"
          />
        </div>
        <div className="field">
          <Label htmlFor="event-available">Disponibilidade</Label>
          <Input
            id="event-available"
            name="available"
            type="number"
            min={0}
            required
            defaultValue={8}
          />
        </div>
        <Button type="submit">Emitir nft.updated</Button>
      </form>
      <form
        className="panel stack"
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          try {
            window.__kurioMocks!.advanceOrder(
              String(form.get('id')),
              form.get('status') === 'confirmed' ? 'confirmed' : 'declined',
            )
            toast.success('Pedido atualizado.')
          } catch (error) {
            toast.error(errorMessage(error))
          }
        }}
      >
        <h2>Avançar pedido pendente</h2>
        <div className="field">
          <Label htmlFor="event-order">ID do pedido</Label>
          <Input id="event-order" name="id" required />
        </div>
        <div className="field">
          <Label htmlFor="order-status">Resultado</Label>
          <select id="order-status" name="status" className="rounded-md border bg-ink p-3">
            <option value="confirmed">Confirmado</option>
            <option value="declined">Recusado</option>
          </select>
        </div>
        <Button type="submit">Emitir order.updated</Button>
      </form>
    </div>
  )
}
