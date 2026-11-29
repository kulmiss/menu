@php
    /*
     * Landing 3 (owner, 2026-11-29): "Minimal" — a quiet hero over a dotted
     * backdrop and a giant faint wordmark, then one dark pricing band. It
     * reuses the shared landing data ($this->landing()): platform name, the
     * hero headline/subline, the main call-to-action and the live plans and
     * prices. No new editor — the content is the same the other landings use.
     * English only for now; /landing3 is always noindex until it is the home.
     */
    $title = $t('meta_title', ['name' => $platform]);
    $paidPlans = collect($plans)->reject(fn ($p) => $p['free'])->values();
    $cheapest = $paidPlans->sortBy('price_value')->first();
    $brand = $colors['brand'];
@endphp
<!DOCTYPE html>
<html lang="{{ $locale }}" dir="ltr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $title }}</title>
    <meta name="description" content="{{ $description }}">
    <meta name="theme-color" content="{{ $brand }}">
    @unless($isHome)
        <meta name="robots" content="noindex">
    @endunless
    <link rel="icon" href="{{ $logo ?? '/favicon.ico' }}">
    <style>
        *{box-sizing:border-box;margin:0;padding:0}
        :root{
            --brand:{{ $brand }};--on-brand:{{ $colors['on_brand'] }};
            --bg:#ffffff;--fg:#0b1220;--muted:#64748b;--line:#e8eaf0;
            --dark:#0b0f1a;--dark-card:#121826;--dark-line:#232c3f;--dark-muted:#94a3b8;--dark-fg:#f3f5f9
        }
        html{scroll-behavior:smooth}
        body{font-family:'Inter',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:var(--fg);background:var(--bg);line-height:1.6;-webkit-font-smoothing:antialiased}
        a{color:inherit;text-decoration:none}
        .wrap{max-width:1040px;margin-inline:auto;padding-inline:1.25rem}
        .btn{display:inline-flex;align-items:center;gap:.5rem;min-height:2.9rem;padding:0 1.4rem;border-radius:.65rem;font-weight:600;font-size:.95rem;border:1px solid transparent;transition:transform .08s ease,opacity .15s ease}
        .btn:active{transform:scale(.98)}
        .btn-brand{background:var(--brand);color:var(--on-brand)}
        .btn-brand:hover{opacity:.92}
        .btn-ghost{background:#eef1f6;color:var(--fg)}
        .btn-ghost:hover{background:#e6eaf1}
        .btn-line{border-color:var(--dark-line);color:var(--dark-fg);width:100%;justify-content:center}
        .btn-line:hover{background:#1b2235}

        /* Hero */
        .hero{position:relative;overflow:hidden;text-align:center;padding:clamp(5rem,16vh,9rem) 0 clamp(4rem,10vh,6rem)}
        .hero::before{content:"";position:absolute;inset:0;z-index:0;
            background-image:radial-gradient(color-mix(in srgb,var(--brand) 22%,transparent) 1.1px,transparent 1.2px);
            background-size:22px 22px;
            -webkit-mask-image:radial-gradient(ellipse 80% 70% at 50% 42%,#000 10%,transparent 72%);
            mask-image:radial-gradient(ellipse 80% 70% at 50% 42%,#000 10%,transparent 72%);
            opacity:.5}
        .hero .mark{position:absolute;inset:0;z-index:0;display:grid;place-items:center;pointer-events:none}
        .hero .mark span{font-size:clamp(5rem,22vw,16rem);font-weight:800;letter-spacing:.02em;color:var(--fg);opacity:.035;white-space:nowrap;text-transform:uppercase}
        .hero .inner{position:relative;z-index:1}
        .hero h1{font-size:clamp(1.7rem,4.6vw,3rem);font-weight:800;letter-spacing:.14em;text-transform:uppercase;line-height:1.2;max-width:18ch;margin-inline:auto}
        .hero p.sub{color:var(--muted);max-width:46ch;margin:1.6rem auto 0;font-size:1.05rem}
        .cta-row{display:flex;flex-wrap:wrap;gap:.75rem;justify-content:center;margin-top:1.8rem}
        .price-note{margin-top:1.1rem;color:var(--muted);font-size:.9rem}

        /* Pricing band */
        .band{background:var(--dark);color:var(--dark-fg);padding:clamp(3.5rem,9vh,6rem) 0}
        .band h2{text-align:center;font-size:clamp(1.8rem,5vw,3rem);font-weight:800;letter-spacing:-.01em}
        .band .lede{text-align:center;color:var(--dark-muted);margin:.6rem auto 0;max-width:52ch}
        .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(248px,1fr));gap:1rem;margin-top:2.5rem}
        .card{background:var(--dark-card);border:1px solid var(--dark-line);border-radius:1rem;padding:1.5rem;display:flex;flex-direction:column;gap:1rem}
        .card.hl{border-color:var(--brand);box-shadow:0 0 0 1px var(--brand)}
        .card h3{font-size:1.15rem;font-weight:700}
        .card .desc{color:var(--dark-muted);font-size:.9rem;margin-top:-.4rem}
        .price{display:flex;align-items:baseline;gap:.5rem}
        .price b{font-size:2.3rem;font-weight:800;letter-spacing:-.02em}
        .price small{color:var(--dark-muted);font-size:.85rem;line-height:1.2}
        .feat{list-style:none;display:grid;gap:.55rem;margin-top:.25rem}
        .feat li{display:flex;gap:.55rem;align-items:flex-start;color:var(--dark-fg);font-size:.9rem}
        .feat svg{flex:none;margin-top:.15rem;color:var(--brand)}
        .band .fine{text-align:center;color:var(--dark-muted);font-size:.82rem;margin-top:2rem}

        /* Footer + chat */
        .foot{padding:2.5rem 0;text-align:center;color:var(--muted);font-size:.85rem}
        .chat{position:fixed;right:1rem;bottom:1rem;z-index:20;display:inline-flex;align-items:center;gap:.5rem;background:#16a34a;color:#fff;padding:.7rem 1.1rem;border-radius:999px;font-weight:600;font-size:.9rem;box-shadow:0 6px 20px rgba(0,0,0,.2)}
        .chat:hover{background:#15803d}
        @media (max-width:520px){.hero h1{letter-spacing:.08em}}
    </style>
</head>
<body data-landing="3">
    <section class="hero">
        <div class="mark"><span>{{ $platform }}</span></div>
        <div class="wrap inner">
            <h1>{{ $headline }}</h1>
            <p class="sub">{{ $subline }}</p>
            <div class="cta-row">
                @if($cta)
                    <a class="btn btn-brand" href="{{ $cta['href'] }}" @if($cta['external']) target="_blank" rel="noopener" @endif>{{ $cta['label'] }}</a>
                @endif
                @if(!empty($plans))
                    <a class="btn btn-ghost" href="#pricing">{{ __('landing.nav.pricing') }}</a>
                @endif
            </div>
            @if($cheapest)
                <p class="price-note">{{ __('landing.hero.from', ['price' => $cheapest['price']]) }} {{ $cheapest['per'] }}</p>
            @endif
        </div>
    </section>

    @if(!empty($plans))
        <section class="band" id="pricing">
            <div class="wrap">
                <h2>{{ __('landing.pricing.title') }}</h2>
                <p class="lede">{{ __('landing.pricing.subtitle') }}</p>
                <div class="cards">
                    @foreach($plans as $plan)
                        <div class="card @if($plan['highlight']) hl @endif">
                            <h3>{{ $plan['name'] }}</h3>
                            <div class="price">
                                <b>{{ $plan['price'] }}</b>
                                <small>{{ $plan['per'] }}</small>
                            </div>
                            @php $link = $plan['free'] ? $cta : ($plan['contact'] ?? $cta); @endphp
                            @if($link)
                                <a class="btn btn-line" href="{{ $link['href'] }}" @if(!empty($link['external']) || !empty($link['whatsapp'])) target="_blank" rel="noopener" @endif>{{ $link['label'] }}</a>
                            @endif
                            <ul class="feat">
                                @foreach(array_slice(array_merge($plan['limits'] ?? [], $plan['features'] ?? []), 0, 6) as $line)
                                    <li>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>
                                        <span>{{ $line }}</span>
                                    </li>
                                @endforeach
                            </ul>
                        </div>
                    @endforeach
                </div>
                @if($cheapest)
                    <p class="fine">{{ $cheapest['currency'] }} · {{ __('landing.pricing.upgrade_note') }}</p>
                @endif
            </div>
        </section>
    @endif

    <footer class="foot">
        <div class="wrap">© {{ date('Y') }} {{ $platform }}</div>
    </footer>

    @if($chat)
        <a class="chat" href="{{ $chat }}" target="_blank" rel="noopener" aria-label="WhatsApp">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.8 4.9-1.3A10 10 0 1 0 12 2Zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.7-.1-.4-.1-.9-.3-1.6-.6-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8 0-1.3.7-2 .9-2.2.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .5-.1.2-.1.3-.3.5l-.3.4c-.1.1-.2.3-.1.5.1.2.6 1 1.3 1.6.9.8 1.6 1 1.9 1.2.2.1.4.1.5-.1.1-.2.6-.7.8-.9.2-.3.3-.2.6-.1l1.8.9c.3.1.4.2.5.3.1.2.1.8-.2 1.4Z"/></svg>
        </a>
    @endif
</body>
</html>
