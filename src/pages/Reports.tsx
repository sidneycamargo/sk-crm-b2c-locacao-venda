import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart'
import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Line,
  LineChart,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { Download, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'

const monthlyData = [
  { month: 'Jan', locacao: 120, venda: 45 },
  { month: 'Fev', locacao: 150, venda: 52 },
  { month: 'Mar', locacao: 180, venda: 61 },
  { month: 'Abr', locacao: 140, venda: 48 },
  { month: 'Mai', locacao: 210, venda: 70 },
  { month: 'Jun', locacao: 250, venda: 85 },
]

const sourceData = [
  { name: 'WhatsApp', value: 400, color: 'hsl(var(--chart-1))' },
  { name: 'Instagram', value: 300, color: 'hsl(var(--chart-2))' },
  { name: 'Facebook', value: 200, color: 'hsl(var(--chart-3))' },
  { name: 'Site', value: 150, color: 'hsl(var(--chart-4))' },
]

export default function Reports() {
  return (
    <div className="space-y-6 animate-fade-in pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Relatórios</h1>
          <p className="text-muted-foreground">Métricas e análises detalhadas do CRM.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline">
            <Printer className="h-4 w-4 mr-2" /> Imprimir
          </Button>
          <Button>
            <Download className="h-4 w-4 mr-2" /> Exportar CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="col-span-2 shadow-sm">
          <CardHeader>
            <CardTitle>Fechamentos Mensais</CardTitle>
            <CardDescription>
              Comparativo entre Locação e Venda ao longo do semestre.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[350px]">
            <ChartContainer
              config={{
                locacao: { label: 'Locação', color: 'hsl(var(--primary))' },
                venda: { label: 'Venda', color: 'hsl(var(--chart-2))' },
              }}
              className="h-full w-full"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 20, right: 20, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis fontSize={12} tickLine={false} axisLine={false} />
                  <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar dataKey="locacao" fill="var(--color-locacao)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="venda" fill="var(--color-venda)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Origem de Leads</CardTitle>
            <CardDescription>Canais de captação de clientes.</CardDescription>
          </CardHeader>
          <CardContent className="h-[350px] flex flex-col justify-center">
            <ChartContainer
              config={{
                WhatsApp: { label: 'WhatsApp', color: 'hsl(var(--chart-1))' },
                Instagram: { label: 'Instagram', color: 'hsl(var(--chart-2))' },
                Facebook: { label: 'Facebook', color: 'hsl(var(--chart-3))' },
                Site: { label: 'Site', color: 'hsl(var(--chart-4))' },
              }}
              className="h-[250px] w-full"
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sourceData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {sourceData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                  <ChartLegend content={<ChartLegendContent />} className="mt-4" />
                </PieChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Evolução de Receita Projetada</CardTitle>
          <CardDescription>Crescimento do VGV (Valor Geral de Vendas) estimado.</CardDescription>
        </CardHeader>
        <CardContent className="h-[300px]">
          <ChartContainer
            config={{ valor: { label: 'VGV (Milhões)', color: 'hsl(var(--chart-3))' } }}
            className="h-full w-full"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData} margin={{ top: 20, right: 20, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis fontSize={12} tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                <Line
                  type="monotone"
                  dataKey="venda"
                  stroke="var(--color-valor)"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  )
}
