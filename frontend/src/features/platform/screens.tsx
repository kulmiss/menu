import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import {
  AlertTriangle,
  ChevronsDownUp,
  ChevronsUpDown,
  ExternalLink,
  Loader2,
  Plus,
  RotateCcw,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSetupWizard } from '@/stores/setup-wizard-store'
import { validationErrors } from '@/lib/api'
import { toast } from '@/lib/toast'
import { useOpenSections } from '@/hooks/use-open-sections'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { CollapsibleCard } from '@/components/collapsible-card'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { type Col, DataTable } from '@/components/data-table'
import { MENU_STYLES } from '@/features/appearance/api'
import {
  FEATURES,
  LIMITS,
  type PlanRow,
  announcementsQ,
  type PaymentRow,
  fetchPage,
  money,
  pkeys,
  plansQ,
  send,
  settingsQ,
  themesQ,
  usePlatformMutation,
} from './api'
import { EmailSettings } from './email-settings'
import { FeatureSwitches, useGloballyOff } from './feature-switches'
import { BillingSettings, type BillingSettingsData } from './invoices'
import { PageTitle } from './layout'
import { ShareImageCard } from './share-image'
import {
  EmailLogoCard,
  SignupSettings,
  type SignupSettingsData,
} from './signup-settings'
import { ThemePreview } from './theme-preview'

function useErrors() {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const first = Object.values(errors)[0]
  return {
    errors,
    setErrors,
    first,
    catchErr: (err: unknown) => setErrors(validationErrors(err) ?? {}),
  }
}

// ---- Plans -------------------------------------------------------------

export function PlansPage() {
  const { t } = useTranslation()
  const plans = useQuery(plansQ())
  const [editing, setEditing] = useState<PlanRow | 'new' | null>(null)
  return (
    <>
      <PageTitle
        title={t('platform.nav.plans')}
        hint={t('platform.plans.hint')}
      >
        <Button onClick={() => setEditing('new')}>
          <Plus /> {t('platform.plans.new')}
        </Button>
      </PageTitle>
      {plans.isPending ? (
        <Skeleton className='h-40' />
      ) : (
        <div className='grid gap-3 md:grid-cols-2'>
          {plans.data?.map((p) => (
            <Card
              key={p.id}
              className='cursor-pointer py-4 hover:bg-accent/40'
              onClick={() => setEditing(p)}
            >
              <CardContent className='grid gap-1 text-sm'>
                <div className='flex items-center gap-2'>
                  <p className='text-base font-semibold'>
                    {p.name.en ?? p.slug}
                  </p>
                  {!p.is_active && (
                    <Badge variant='outline'>{t('platform.off')}</Badge>
                  )}
                  {!p.is_public && (
                    <Badge variant='secondary'>
                      {t('platform.plans.hidden')}
                    </Badge>
                  )}
                </div>
                <p>
                  {money(p.price_minor, p.currency)} /{' '}
                  {t(`platform.plans.${p.interval}`)}
                  {p.price_year_minor != null &&
                    ` · ${money(p.price_year_minor, p.currency)} / ${t('platform.plans.year')}`}{' '}
                  · {t('platform.plans.trial', { count: p.trial_days })}
                </p>
                {p.replaced_by_plan_id != null && (
                  <p className='text-muted-foreground'>
                    {t('platform.plans.replaced', {
                      name:
                        plans.data?.find((x) => x.id === p.replaced_by_plan_id)
                          ?.name.en ?? '',
                    })}
                  </p>
                )}
                <p className='text-muted-foreground'>
                  {LIMITS.filter((k) => p.limits[k] != null)
                    .map((k) => `${t(`platform.limits.${k}`)} ${p.limits[k]}`)
                    .join(' · ') || t('platform.plans.no_limits')}
                </p>
                <p className='text-muted-foreground'>
                  {t('platform.plans.restaurants', { count: p.restaurants })}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {editing && (
        <PlanDialog
          plan={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}

function PlanDialog({
  plan,
  onClose,
}: {
  plan: PlanRow | null
  onClose: () => void
}) {
  const { t } = useTranslation()
  const globallyOff = useGloballyOff()
  const save = usePlatformMutation((body: object) =>
    plan ? send('patch', `plans/${plan.id}`, body) : send('post', 'plans', body)
  )
  const e = useErrors()
  const [v, setV] = useState({
    name: plan?.name.en ?? '',
    slug: plan?.slug ?? '',
    price: plan ? String(plan.price_minor / 100) : '',
    price_year:
      plan?.price_year_minor != null ? String(plan.price_year_minor / 100) : '',
    currency: plan?.currency ?? 'ETB',
    interval: plan?.interval ?? 'month',
    trial_days: String(plan?.trial_days ?? 14),
    limits: Object.fromEntries(
      LIMITS.map((k) => [
        k,
        plan?.limits[k] != null ? String(plan.limits[k]) : '',
      ])
    ),
    features: {
      ...Object.fromEntries(FEATURES.map((f) => [f, f !== 'remove_branding'])),
      ...(plan?.features ?? {}),
    } as Record<string, boolean>,
    is_public: plan?.is_public ?? true,
    is_active: plan?.is_active ?? true,
  })

  async function submit(ev: React.FormEvent) {
    ev.preventDefault()
    try {
      await save.mutateAsync({
        name: { ...(plan?.name ?? {}), en: v.name },
        slug: v.slug,
        price_minor: Math.round(Number(v.price || 0) * 100),
        price_year_minor:
          v.price_year === '' ? null : Math.round(Number(v.price_year) * 100),
        currency: v.currency.toUpperCase(),
        interval: v.interval,
        trial_days: Number(v.trial_days),
        limits: Object.fromEntries(
          Object.entries(v.limits).map(([k, n]) => [
            k,
            n === '' ? null : Number(n),
          ])
        ),
        features: v.features,
        is_public: v.is_public,
        is_active: v.is_active,
      })
      onClose()
    } catch (err) {
      e.catchErr(err)
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-lg'>
        <form onSubmit={submit} className='grid gap-3'>
          <DialogHeader>
            <DialogTitle>
              {plan ? t('platform.plans.edit') : t('platform.plans.new')}
            </DialogTitle>
          </DialogHeader>
          <div className='grid gap-3 sm:grid-cols-2'>
            <div className='grid gap-1'>
              <Label htmlFor='pl-name'>{t('platform.plans.name')}</Label>
              <Input
                id='pl-name'
                value={v.name}
                onChange={(x) => setV({ ...v, name: x.target.value })}
              />
            </div>
            <div className='grid gap-1'>
              <Label htmlFor='pl-slug'>{t('platform.plans.slug')}</Label>
              <Input
                id='pl-slug'
                className='font-mono'
                value={v.slug}
                onChange={(x) =>
                  setV({ ...v, slug: x.target.value.toLowerCase() })
                }
              />
            </div>
            <div className='grid gap-1'>
              <Label htmlFor='pl-price'>{t('platform.plans.price')}</Label>
              <Input
                id='pl-price'
                inputMode='decimal'
                value={v.price}
                onChange={(x) => setV({ ...v, price: x.target.value })}
              />
            </div>
            <div className='grid gap-1'>
              <Label htmlFor='pl-year'>{t('platform.plans.price_year')}</Label>
              <Input
                id='pl-year'
                inputMode='decimal'
                placeholder={t('platform.plans.price_year_none')}
                value={v.price_year}
                onChange={(x) => setV({ ...v, price_year: x.target.value })}
              />
            </div>
            <div className='grid grid-cols-2 gap-2'>
              <div className='grid gap-1'>
                <Label htmlFor='pl-cur'>{t('platform.plans.currency')}</Label>
                <Input
                  id='pl-cur'
                  maxLength={3}
                  value={v.currency}
                  onChange={(x) => setV({ ...v, currency: x.target.value })}
                />
              </div>
              <div className='grid gap-1'>
                <Label>{t('platform.plans.per')}</Label>
                <Select
                  value={v.interval}
                  onValueChange={(x) =>
                    setV({ ...v, interval: x as 'month' | 'year' })
                  }
                >
                  <SelectTrigger aria-label={t('platform.plans.per')}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='month'>
                      {t('platform.plans.month')}
                    </SelectItem>
                    <SelectItem value='year'>
                      {t('platform.plans.year')}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className='grid gap-1'>
              <Label htmlFor='pl-trial'>{t('platform.plans.trial_days')}</Label>
              <Input
                id='pl-trial'
                inputMode='numeric'
                value={v.trial_days}
                onChange={(x) => setV({ ...v, trial_days: x.target.value })}
              />
            </div>
          </div>
          <fieldset className='grid gap-2'>
            <legend className='mb-1 text-sm font-medium'>
              {t('platform.plans.limits')}
            </legend>
            <div className='grid grid-cols-2 gap-2 sm:grid-cols-4'>
              {LIMITS.map((k) => (
                <div key={k} className='grid gap-1'>
                  <Label htmlFor={`lim-${k}`} className='text-xs'>
                    {t(`platform.limits.${k}`)}
                  </Label>
                  <Input
                    id={`lim-${k}`}
                    inputMode='numeric'
                    placeholder='∞'
                    value={v.limits[k]}
                    onChange={(x) =>
                      setV({
                        ...v,
                        limits: {
                          ...v.limits,
                          [k]: x.target.value.replace(/\D/g, ''),
                        },
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </fieldset>
          <fieldset className='grid gap-2'>
            <legend className='mb-1 text-sm font-medium'>
              {t('platform.restaurants.features')}
            </legend>
            {FEATURES.map((f) => (
              <label key={f} className='flex items-center gap-2 text-sm'>
                <Checkbox
                  checked={v.features[f]}
                  onCheckedChange={(on) =>
                    setV({
                      ...v,
                      features: { ...v.features, [f]: on === true },
                    })
                  }
                />
                {t(`platform.features.${f}`)}
                {globallyOff.has(f) && (
                  <span className='text-xs text-destructive'>
                    {t('platform.switches.global_off')}
                  </span>
                )}
              </label>
            ))}
          </fieldset>
          <div className='flex flex-wrap gap-6'>
            <label className='flex items-center gap-2 text-sm'>
              <Switch
                checked={v.is_public}
                onCheckedChange={(x) => setV({ ...v, is_public: x })}
              />
              {t('platform.plans.public')}
            </label>
            <label className='flex items-center gap-2 text-sm'>
              <Switch
                checked={v.is_active}
                onCheckedChange={(x) => setV({ ...v, is_active: x })}
              />
              {t('platform.plans.active')}
            </label>
          </div>
          {e.first && <p className='text-sm text-destructive'>{e.first}</p>}
          <DialogFooter>
            <Button type='button' variant='outline' onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button type='submit' disabled={save.isPending}>
              {save.isPending && <Loader2 className='animate-spin' />}
              {t('common.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ---- Payments ----------------------------------------------------------

export function PaymentsPage() {
  const { t } = useTranslation()
  const plans = useQuery(plansQ())
  const columns: Col<PaymentRow>[] = [
    {
      id: 'paid_at',
      label: t('platform.payments.col.paid_at'),
      sort: 'paid_at',
      text: (p) => p.paid_at,
      cell: (p) => <span className='tabular-nums'>{p.paid_at}</span>,
    },
    {
      id: 'restaurant',
      label: t('platform.payments.col.restaurant'),
      primary: true,
      sort: 'restaurant',
      text: (p) => p.tenant?.name ?? '',
      cell: (p) => p.tenant?.name ?? '—',
    },
    {
      id: 'amount',
      label: t('platform.payments.col.amount'),
      sort: 'amount',
      align: 'end',
      text: (p) => p.amount_minor / 100,
      cell: (p) => money(p.amount_minor, p.currency),
    },
    {
      id: 'method',
      label: t('platform.payments.col.method'),
      text: (p) => t(`platform.methods.${p.method}`),
      cell: (p) => t(`platform.methods.${p.method}`),
    },
    {
      id: 'reference',
      label: t('platform.payments.col.reference'),
      text: (p) => p.reference ?? '',
      cell: (p) => p.reference ?? '',
    },
    {
      id: 'plan',
      label: t('platform.restaurants.plan'),
      hidden: true,
      text: (p) => p.plan ?? '',
      cell: (p) => p.plan ?? '—',
    },
    {
      id: 'period',
      label: t('platform.payments.col.period'),
      sort: 'period_end',
      text: (p) => `${p.period_start} – ${p.period_end}`,
      cell: (p) => (
        <span className='tabular-nums'>
          {p.period_start} → {p.period_end}
        </span>
      ),
    },
  ]

  return (
    <>
      <PageTitle
        title={t('platform.nav.payments')}
        hint={t('platform.payments.hint')}
      />
      <DataTable<PaymentRow>
        id='platform-payments'
        queryKey={[...pkeys.all, 'payments', 'table']}
        fetch={(params) => fetchPage<PaymentRow>('payments', params)}
        csvUrl={(params) => `/api/v1/super/payments?format=csv&${params}`}
        columns={columns}
        rowId={(p) => p.id}
        searchPlaceholder={t('platform.payments.search')}
        dateLabel={t('platform.payments.col.paid_at')}
        filters={[
          {
            id: 'method',
            label: t('platform.payments.col.method'),
            options: ['cash', 'bank', 'mobile_money', 'other'].map((m) => ({
              value: m,
              label: t(`platform.methods.${m}`),
            })),
          },
          {
            id: 'plan',
            label: t('platform.restaurants.plan'),
            options: (plans.data ?? []).map((p) => ({
              value: String(p.id),
              label: p.name.en ?? p.slug,
            })),
          },
        ]}
        empty={t('platform.payments.none')}
        summary={(meta) => (
          <>
            {t('platform.payments.total')}:{' '}
            <b className='tabular-nums'>
              {Object.entries(meta.totals ?? {})
                .map(([c, v]) => money(v, c))
                .join(' · ') || '—'}
            </b>
          </>
        )}
      />
    </>
  )
}

// ---- Themes ------------------------------------------------------------

export function ThemesPage() {
  const { t } = useTranslation()
  const themes = useQuery(themesQ())
  const save = usePlatformMutation(
    ({ id, ...body }: { id?: number } & Record<string, unknown>) =>
      id ? send('patch', `themes/${id}`, body) : send('post', 'themes', body)
  )
  const e = useErrors()
  const [v, setV] = useState({
    name: '',
    primary: '#b4432a',
    font: 'system',
    style: 'grid',
  })

  return (
    <>
      <PageTitle
        title={t('platform.nav.themes')}
        hint={t('platform.themes.hint')}
      />
      <div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]'>
        <div className='grid min-w-0 gap-4'>
          <div className='grid gap-3 md:grid-cols-2'>
            {themes.data?.map((th) => (
              <Card key={th.id} className='py-3'>
                <CardContent className='flex items-center gap-3 text-sm'>
                  <span
                    className='size-8 rounded-full border'
                    style={{ background: th.primary }}
                  />
                  <div className='flex-1'>
                    <p className='font-medium'>{th.name.en}</p>
                    <p className='text-muted-foreground'>
                      {t(`platform.themes.fonts.${th.font}`)} ·{' '}
                      {t(`platform.themes.styles.${th.style}`)}
                    </p>
                  </div>
                  <Switch
                    aria-label={t('platform.themes.offered', {
                      name: th.name.en,
                    })}
                    checked={th.is_active}
                    onCheckedChange={(on) =>
                      save.mutate({ id: th.id, is_active: on })
                    }
                  />
                </CardContent>
              </Card>
            ))}
          </div>
          <Card>
            <CardHeader>
              <CardTitle>{t('platform.themes.new')}</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                className='flex flex-wrap items-end gap-2'
                onSubmit={async (ev) => {
                  ev.preventDefault()
                  try {
                    await save.mutateAsync({ ...v, name: { en: v.name } })
                    setV({ ...v, name: '' })
                  } catch (err) {
                    e.catchErr(err)
                  }
                }}
              >
                <div className='grid gap-1'>
                  <Label htmlFor='th-name'>{t('platform.themes.name')}</Label>
                  <Input
                    id='th-name'
                    value={v.name}
                    onChange={(x) => setV({ ...v, name: x.target.value })}
                  />
                </div>
                <div className='grid gap-1'>
                  <Label htmlFor='th-col'>{t('platform.themes.colour')}</Label>
                  <input
                    id='th-col'
                    type='color'
                    className='h-9 w-14 rounded border'
                    value={v.primary}
                    onChange={(x) => setV({ ...v, primary: x.target.value })}
                  />
                </div>
                {(['font', 'style'] as const).map((k) => (
                  <div key={k} className='grid gap-1'>
                    <Label>{t(`platform.themes.${k}`)}</Label>
                    <Select
                      value={v[k]}
                      onValueChange={(x) => setV({ ...v, [k]: x })}
                    >
                      <SelectTrigger
                        className='w-36'
                        aria-label={t(`platform.themes.${k}`)}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(k === 'font'
                          ? ['system', 'serif', 'rounded']
                          : MENU_STYLES
                        ).map((o) => (
                          <SelectItem key={o} value={o}>
                            {t(
                              `platform.themes.${k === 'font' ? 'fonts' : 'styles'}.${o}`
                            )}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
                <Button
                  type='submit'
                  disabled={!v.name.trim() || save.isPending}
                >
                  <Plus /> {t('platform.add')}
                </Button>
              </form>
              {e.first && (
                <p className='mt-2 text-sm text-destructive'>{e.first}</p>
              )}
            </CardContent>
          </Card>
        </div>
        {/* The new theme on a demo menu, before saving (owner, 2026-11-21). */}
        <ThemePreview values={v} />
      </div>
    </>
  )
}

// ---- Announcements -----------------------------------------------------

export function AnnouncementsPage() {
  const { t } = useTranslation()
  const list = useQuery(announcementsQ())
  const plans = useQuery(plansQ())
  const save = usePlatformMutation((body: object) =>
    send('post', 'announcements', body)
  )
  const remove = usePlatformMutation(
    (id: number) => send('delete', `announcements/${id}`),
    false
  )
  const e = useErrors()
  const [v, setV] = useState({
    title: '',
    body: '',
    level: 'info',
    plan: 'all',
    starts_at: '',
    ends_at: '',
  })

  return (
    <>
      <PageTitle
        title={t('platform.nav.announcements')}
        hint={t('platform.announcements.hint')}
      />
      <Card>
        <CardContent className='pt-6'>
          <form
            className='grid gap-3'
            onSubmit={async (ev) => {
              ev.preventDefault()
              try {
                await save.mutateAsync({
                  title: { en: v.title },
                  body: { en: v.body },
                  level: v.level,
                  plan_ids: v.plan === 'all' ? null : [Number(v.plan)],
                  starts_at: v.starts_at || null,
                  ends_at: v.ends_at || null,
                })
                setV({ ...v, title: '', body: '' })
                toast.success(t('platform.saved'))
              } catch (err) {
                e.catchErr(err)
              }
            }}
          >
            <div className='grid gap-1'>
              <Label htmlFor='an-title'>
                {t('platform.announcements.title')}
              </Label>
              <Input
                id='an-title'
                value={v.title}
                onChange={(x) => setV({ ...v, title: x.target.value })}
              />
            </div>
            <div className='grid gap-1'>
              <Label htmlFor='an-body'>
                {t('platform.announcements.body')}
              </Label>
              <Textarea
                id='an-body'
                rows={3}
                value={v.body}
                onChange={(x) => setV({ ...v, body: x.target.value })}
              />
            </div>
            <div className='flex flex-wrap items-end gap-2'>
              <Select
                value={v.level}
                onValueChange={(x) => setV({ ...v, level: x })}
              >
                <SelectTrigger
                  className='w-32'
                  aria-label={t('platform.announcements.level')}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='info'>
                    {t('platform.announcements.info')}
                  </SelectItem>
                  <SelectItem value='warning'>
                    {t('platform.announcements.warning')}
                  </SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={v.plan}
                onValueChange={(x) => setV({ ...v, plan: x })}
              >
                <SelectTrigger
                  className='w-44'
                  aria-label={t('platform.announcements.audience')}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>
                    {t('platform.announcements.everyone')}
                  </SelectItem>
                  {plans.data?.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.name.en ?? p.slug}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className='grid gap-1'>
                <Label htmlFor='an-s' className='text-xs'>
                  {t('platform.announcements.starts')}
                </Label>
                <Input
                  id='an-s'
                  type='datetime-local'
                  value={v.starts_at}
                  onChange={(x) => setV({ ...v, starts_at: x.target.value })}
                />
              </div>
              <div className='grid gap-1'>
                <Label htmlFor='an-e' className='text-xs'>
                  {t('platform.announcements.ends')}
                </Label>
                <Input
                  id='an-e'
                  type='datetime-local'
                  value={v.ends_at}
                  onChange={(x) => setV({ ...v, ends_at: x.target.value })}
                />
              </div>
              <Button
                type='submit'
                disabled={!v.title.trim() || save.isPending}
              >
                {t('platform.announcements.send')}
              </Button>
            </div>
            {e.first && <p className='text-sm text-destructive'>{e.first}</p>}
          </form>
        </CardContent>
      </Card>
      <ul className='mt-4 grid gap-2'>
        {list.data?.map((a) => (
          <li
            key={a.id}
            className='flex items-start justify-between gap-2 rounded-md border p-3 text-sm'
          >
            <div>
              <p className='font-medium'>
                {a.title.en}{' '}
                {a.level === 'warning' && (
                  <Badge variant='outline'>
                    {t('platform.announcements.warning')}
                  </Badge>
                )}
              </p>
              {a.body.en && (
                <p className='text-muted-foreground'>{a.body.en}</p>
              )}
              <p className='text-xs text-muted-foreground'>
                {a.starts_at?.slice(0, 16) ?? '…'} →{' '}
                {a.ends_at?.slice(0, 16) ?? '…'}
              </p>
            </div>
            <Button
              variant='ghost'
              size='sm'
              onClick={() => remove.mutate(a.id)}
            >
              {t('platform.delete')}
            </Button>
          </li>
        ))}
      </ul>
    </>
  )
}

// ---- Activity log --------------------------------------------------------

type ActivityRow = {
  id: number
  at: string
  tenant: { id: number; name: string | null } | null
  actor: string | null
  impersonator: string | null
  action: string
  subject: string | null
}

/** Groups of action prefixes for the "Area" filter. */
const AREAS: Record<string, string> = {
  platform: 'platform',
  signup: 'signup',
  team: 'invitation|member',
  menu: 'item|menu|category|addon_group|addon_option|tag|media',
  restaurant: 'tenant|branch|table|tables|qr|hours|closure|profile|appearance',
  promotions: 'promotion|price_period',
  insights: 'insights',
}

export function ActivityPage() {
  const { t } = useTranslation()
  const columns: Col<ActivityRow>[] = [
    {
      id: 'at',
      label: t('platform.activity.when'),
      sort: 'at',
      text: (l) => l.at,
      cell: (l) => (
        <span className='whitespace-nowrap text-muted-foreground tabular-nums'>
          {new Date(l.at).toLocaleString()}
        </span>
      ),
    },
    {
      id: 'action',
      label: t('platform.activity.what'),
      primary: true,
      text: (l) => l.action,
      cell: (l) => <span className='font-mono text-xs'>{l.action}</span>,
    },
    {
      id: 'restaurant',
      label: t('platform.restaurants.name'),
      text: (l) => l.tenant?.name ?? t('platform.activity.platform'),
      cell: (l) => l.tenant?.name ?? t('platform.activity.platform'),
    },
    {
      id: 'actor',
      label: t('platform.activity.who'),
      text: (l) => l.actor ?? '',
      cell: (l) => (
        <>
          {l.actor ?? '—'}
          {l.impersonator && (
            <span className='text-destructive'>
              {' '}
              ({t('platform.activity.as', { name: l.impersonator })})
            </span>
          )}
        </>
      ),
    },
    {
      id: 'subject',
      label: t('platform.activity.subject'),
      hidden: true,
      text: (l) => l.subject ?? '',
      cell: (l) => (
        <span className='text-xs text-muted-foreground'>{l.subject}</span>
      ),
    },
  ]
  return (
    <>
      <PageTitle
        title={t('platform.nav.activity')}
        hint={t('platform.activity.hint')}
      />
      <DataTable<ActivityRow>
        id='platform-activity'
        queryKey={[...pkeys.all, 'activity', 'table']}
        fetch={(params) => fetchPage<ActivityRow>('activity', params)}
        csvUrl={(params) => `/api/v1/super/activity?format=csv&${params}`}
        columns={columns}
        rowId={(l) => l.id}
        searchPlaceholder={t('platform.activity.search')}
        dateLabel={t('platform.activity.when')}
        filters={[
          {
            id: 'scope',
            label: t('platform.activity.scope'),
            options: [
              { value: 'platform', label: t('platform.activity.platform') },
              {
                value: 'restaurants',
                label: t('platform.activity.restaurants'),
              },
            ],
          },
          {
            id: 'area',
            label: t('platform.activity.area'),
            options: Object.entries(AREAS).map(([k, v]) => ({
              value: v,
              label: t(`platform.activity.areas.${k}`),
            })),
          },
        ]}
      />
    </>
  )
}

// ---- Settings -----------------------------------------------------------

export function SettingsPage() {
  const { t } = useTranslation()
  const settings = useQuery(settingsQ())
  const navigate = useNavigate()
  // Settings → Landing page moved to its own page (owner, 2026-11-17); old links still work.
  useEffect(() => {
    if (window.location.hash === '#landing')
      void navigate({
        to: '/platform/$section',
        params: { section: 'landing' },
        replace: true,
      })
  }, [navigate])
  if (!settings.data) return <Skeleton className='h-64' />
  return <SettingsForm initial={settings.data} t={t} />
}

function SettingsForm({
  initial,
  t,
}: {
  initial: Record<string, string | null>
  t: (k: string) => string
}) {
  const save = usePlatformMutation((body: object) =>
    send('put', 'settings', body)
  )
  const e = useErrors()
  const legal = useOpenSections('platform-settings', LEGAL_CLOSED, LEGAL_IDS)
  const [v, setV] = useState({
    name: initial.name ?? '',
    support_email: initial.support_email ?? '',
    domain: initial.domain ?? '',
    default_currency: initial.default_currency ?? 'ETB',
    terms: initial.terms ?? '',
    privacy: initial.privacy ?? '',
    about: initial.about ?? '',
    contact: initial.contact ?? '',
    cookies: initial.cookies ?? '',
  })
  // The texts as last saved: only changed ones are sent, so saving the name never touches the Terms.
  const [savedLegal, setSavedLegal] = useState(() => legalOf(v))
  const legalChanged = (k: LegalPage) => v[k] !== savedLegal[k]
  const updatedAt = (initial as unknown as { legal_updated_at?: LegalDates })
    .legal_updated_at
  const input = (
    k: keyof typeof v,
    props: React.ComponentProps<typeof Input> = {}
  ) => (
    <div className='grid gap-1'>
      <Label htmlFor={`st-${k}`}>{t(`platform.settings.${k}`)}</Label>
      <Input
        id={`st-${k}`}
        value={v[k]}
        onChange={(x) => setV({ ...v, [k]: x.target.value })}
        {...props}
      />
      {e.errors[k] && <p className='text-sm text-destructive'>{e.errors[k]}</p>}
    </div>
  )
  const general = (
    <Card className='max-w-2xl'>
      <CardHeader>
        <CardTitle>{t('platform.settings.tabs.general')}</CardTitle>
        <CardDescription>{t('platform.settings.general_hint')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className='grid gap-4'
          onSubmit={async (ev) => {
            ev.preventDefault()
            const sent = legalOf(v)
            try {
              await save.mutateAsync({
                name: v.name,
                support_email: v.support_email || null,
                domain: v.domain || null,
                default_currency: v.default_currency,
                ...Object.fromEntries(
                  LEGAL_PAGES.filter(legalChanged).map((k) => [k, v[k]])
                ),
              })
              setSavedLegal(sent)
              e.setErrors({})
              toast.success(t('platform.saved'))
            } catch (err) {
              const errors = validationErrors(err) ?? {}
              e.setErrors(errors)
              // A text with an error opens, scrolls into view and takes the focus.
              const page = LEGAL_PAGES.find((k) => errors[k])
              if (page) legal.reveal(page, true)
            }
          }}
        >
          <div className='grid gap-4 sm:grid-cols-2'>
            {input('name')}
            {input('support_email', { type: 'email' })}
            {input('domain', { placeholder: 'menu.example.com' })}
            {input('default_currency', { maxLength: 3 })}
          </div>
          <Alert>
            <AlertTriangle aria-hidden />
            <AlertTitle className='line-clamp-none'>
              {t('platform.legal.draft')}
            </AlertTitle>
            <AlertDescription>{t('platform.legal.format')}</AlertDescription>
          </Alert>
          <div className='flex justify-end'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='min-h-11 sm:min-h-9'
              onClick={() => legal.setAll(!legal.allOpen)}
            >
              {legal.allOpen ? (
                <ChevronsDownUp aria-hidden />
              ) : (
                <ChevronsUpDown aria-hidden />
              )}
              {t(legal.allOpen ? 'common.collapse_all' : 'common.expand_all')}
            </Button>
          </div>
          {LEGAL_PAGES.map((k) => (
            <CollapsibleCard
              key={k}
              id={LEGAL_IDS[k]}
              open={legal.open[k]}
              onOpenChange={(open) => legal.setOpen(k, open)}
              title={t(`platform.settings.${k}`)}
              summary={legalSummary(t, v[k], updatedAt?.[k] ?? null)}
              changed={legalChanged(k)}
              className='shadow-none'
            >
              <LegalField
                page={k}
                value={v[k]}
                error={e.errors[k]}
                onChange={(text) => setV((x) => ({ ...x, [k]: text }))}
                onReset={(text) => {
                  // The reset is saved at once: the text and its saved copy both change.
                  setV((x) => ({ ...x, [k]: text }))
                  setSavedLegal((x) => ({ ...x, [k]: text }))
                }}
                t={t}
              />
            </CollapsibleCard>
          ))}
          <Button
            type='submit'
            className='justify-self-start'
            disabled={save.isPending}
          >
            {t('common.save')}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
  return (
    <>
      <PageTitle title={t('platform.nav.settings')}>
        <Button
          variant='outline'
          className='min-h-11 sm:min-h-9'
          onClick={() => useSetupWizard.getState().setOpen(true)}
        >
          {t('platform.setup.reopen')}
        </Button>
      </PageTitle>
      <SettingsTabs
        t={t}
        tabs={{
          general: (
            <div className='grid gap-6'>
              <HomeDesignCard initial={initial.home_design} t={t} />
              {general}
            </div>
          ),
          features: <FeatureSwitches />,
          signup: (
            <SignupSettings
              initial={initial as unknown as SignupSettingsData}
            />
          ),
          billing: (
            <BillingSettings
              initial={initial as unknown as BillingSettingsData}
            />
          ),
          branding: (
            <div className='grid gap-6'>
              <EmailLogoCard url={initial.logo_url} />
              <ShareImageCard
                url={initial.share_image_url ?? ''}
                custom={!!initial.share_image}
              />
            </div>
          ),
          email: <EmailSettings />,
        }}
      />
    </>
  )
}

/**
 * The home page design (owner, 2026-11-22): Landing 1 or Landing 2. Saved the
 * moment it is picked; switching back works the same way.
 */
function HomeDesignCard({
  initial,
  t,
}: {
  initial: string | null
  t: (k: string, o?: Record<string, unknown>) => string
}) {
  const [design, setDesign] = useState(
    initial === 'landing2' ? 'landing2' : 'landing1'
  )
  const save = usePlatformMutation((body: object) =>
    send('put', 'settings', body)
  )
  return (
    <Card className='max-w-2xl'>
      <CardHeader>
        <CardTitle>{t('platform.home_design.title')}</CardTitle>
        <CardDescription>{t('platform.home_design.hint')}</CardDescription>
      </CardHeader>
      <CardContent className='grid gap-3'>
        <RadioGroup
          aria-label={t('platform.home_design.title')}
          value={design}
          disabled={save.isPending}
          onValueChange={async (next) => {
            const before = design
            setDesign(next)
            try {
              await save.mutateAsync({ home_design: next })
              toast.success(
                t('platform.home_design.saved', {
                  name: t(`platform.home_design.${next}`),
                })
              )
            } catch {
              setDesign(before)
            }
          }}
          className='grid gap-2 sm:grid-cols-2'
        >
          {(['landing1', 'landing2', 'landing3'] as const).map((k) => (
            <Label
              key={k}
              htmlFor={`hd-${k}`}
              className='flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5'
            >
              <RadioGroupItem id={`hd-${k}`} value={k} className='mt-0.5' />
              <span className='grid gap-0.5'>
                <span className='font-medium'>
                  {t(`platform.home_design.${k}`)}
                </span>
                <span className='font-normal text-muted-foreground'>
                  {t(`platform.home_design.${k}_hint`)}
                </span>
              </span>
            </Label>
          ))}
        </RadioGroup>
        <div className='flex flex-wrap gap-2'>
          <Button
            asChild
            variant='outline'
            size='sm'
            className='min-h-11 sm:min-h-8'
          >
            <a href='/' target='_blank' rel='noopener'>
              <ExternalLink aria-hidden /> {t('platform.home_design.view_home')}
            </a>
          </Button>
          <Button
            asChild
            variant='outline'
            size='sm'
            className='min-h-11 sm:min-h-8'
          >
            <a href='/landing2' target='_blank' rel='noopener'>
              <ExternalLink aria-hidden />{' '}
              {t('platform.home_design.view_landing2')}
            </a>
          </Button>
          <Button
            asChild
            variant='outline'
            size='sm'
            className='min-h-11 sm:min-h-8'
          >
            <a href='/landing3' target='_blank' rel='noopener'>
              <ExternalLink aria-hidden />{' '}
              {t('platform.home_design.view_landing3')}
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

/** Terms and Privacy (#181), and About us, Contact us and Cookie info, linked from the footer (#230). */
const LEGAL_PAGES = ['terms', 'privacy', 'about', 'contact', 'cookies'] as const
type LegalPage = (typeof LEGAL_PAGES)[number]
type LegalDates = Partial<Record<LegalPage, string | null>>
/** The long texts start closed (owner, 2026-11-21); #legal-terms opens Terms. */
const LEGAL_CLOSED: Record<LegalPage, boolean> = {
  terms: false,
  privacy: false,
  about: false,
  contact: false,
  cookies: false,
}
const LEGAL_IDS: Record<LegalPage, string> = {
  terms: 'legal-terms',
  privacy: 'legal-privacy',
  about: 'legal-about',
  contact: 'legal-contact',
  cookies: 'legal-cookies',
}
const legalOf = (v: Record<LegalPage, string>) =>
  Object.fromEntries(LEGAL_PAGES.map((k) => [k, v[k]])) as Record<
    LegalPage,
    string
  >

/** "Last updated 12 Nov 2026 · 2,340 words" (or "Default text · …" when never saved). */
function legalSummary(
  t: (k: string, o?: Record<string, unknown>) => string,
  text: string,
  updatedAt: string | null
) {
  const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length
  const count = t('platform.legal.words', {
    count: words,
    formatted: words.toLocaleString('en'),
  })
  if (!updatedAt) return `${t('platform.legal.default_text')} · ${count}`
  const date = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(updatedAt))
  return `${t('platform.legal.updated', { date })} · ${count}`
}

/** One page's text with "View page" and "Reset to default text". */
function LegalField({
  page,
  value,
  error,
  onChange,
  onReset,
  t,
}: {
  page: LegalPage
  value: string
  error?: string
  onChange: (text: string) => void
  onReset: (text: string) => void
  t: (k: string) => string
}) {
  const [confirm, setConfirm] = useState(false)
  const reset = usePlatformMutation(() =>
    send('post', `settings/legal/${page}/reset`, {})
  )
  return (
    <div className='grid gap-1'>
      <div className='flex flex-wrap items-end justify-end gap-2'>
        <Label htmlFor={`st-${page}`} className='sr-only'>
          {t(`platform.settings.${page}`)}
        </Label>
        <div className='flex flex-wrap gap-1'>
          <Button
            asChild
            variant='ghost'
            size='sm'
            className='min-h-11 sm:min-h-8'
          >
            <a href={`/${page}`} target='_blank' rel='noopener'>
              <ExternalLink aria-hidden /> {t('platform.legal.view')}
            </a>
          </Button>
          <Button
            type='button'
            variant='outline'
            size='sm'
            className='min-h-11 sm:min-h-8'
            onClick={() => setConfirm(true)}
          >
            <RotateCcw aria-hidden /> {t('platform.legal.reset')}
          </Button>
        </div>
      </div>
      <Textarea
        id={`st-${page}`}
        rows={14}
        className='font-mono text-sm'
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `st-${page}-error` : undefined}
        onChange={(x) => onChange(x.target.value)}
      />
      {error && (
        <p id={`st-${page}-error`} className='text-sm text-destructive'>
          {error}
        </p>
      )}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t(`platform.legal.reset_title_${page}`)}
        desc={t('platform.legal.reset_desc')}
        confirmText={t('platform.legal.reset')}
        destructive
        isLoading={reset.isPending}
        handleConfirm={async () => {
          const res = (await reset.mutateAsync(undefined)) as {
            data: { data: Record<string, string> }
          }
          onReset(res.data.data[page])
          setConfirm(false)
          toast.success(t('platform.legal.reset_done'))
        }}
      />
    </div>
  )
}

const SETTINGS_TABS = [
  'general',
  'features',
  'signup',
  'billing',
  'branding',
  'email',
] as const
type SettingsTab = (typeof SETTINGS_TABS)[number]

/**
 * Settings split into tabs (side list on wide screens, a scrollable row on
 * phones). Every tab stays mounted, so unsaved edits survive switching; the
 * open tab is kept in the address (#email) so reloads and links land on it.
 */
function SettingsTabs({
  t,
  tabs,
}: {
  t: (k: string) => string
  tabs: Record<SettingsTab, React.ReactNode>
}) {
  const [tab, setTab] = useState<SettingsTab>(() => {
    const hash = window.location.hash.slice(1)
    return (SETTINGS_TABS as readonly string[]).includes(hash)
      ? (hash as SettingsTab)
      : 'general'
  })
  return (
    <Tabs
      value={tab}
      onValueChange={(v) => {
        setTab(v as SettingsTab)
        window.history.replaceState(window.history.state, '', `#${v}`)
      }}
      className='gap-6 lg:flex-row lg:items-start'
    >
      <TabsList
        aria-label={t('platform.nav.settings')}
        className='h-auto w-full justify-start overflow-x-auto lg:sticky lg:top-20 lg:w-52 lg:shrink-0 lg:flex-col lg:items-stretch'
      >
        {SETTINGS_TABS.map((k) => (
          <TabsTrigger
            key={k}
            value={k}
            className='min-h-11 flex-none px-3 lg:min-h-9 lg:justify-start'
          >
            {t(`platform.settings.tabs.${k}`)}
          </TabsTrigger>
        ))}
      </TabsList>
      {SETTINGS_TABS.map((k) => (
        <TabsContent
          key={k}
          value={k}
          forceMount
          hidden={tab !== k}
          className='min-w-0'
        >
          {tabs[k]}
        </TabsContent>
      ))}
    </Tabs>
  )
}
