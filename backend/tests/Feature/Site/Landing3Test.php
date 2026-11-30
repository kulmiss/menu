<?php

use App\Models\Plan;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\DB;

/*
 * Landing 3 ("Minimal", owner 2026-11-29): a third home page design at /landing3
 * (a preview: noindex) that the Super Admin can make the home page, and switch
 * back, without losing Landing 1 or Landing 2. It reuses the shared landing
 * content and the live plans and prices.
 */

it('shows Landing 3 at /landing3 as a noindex preview with the live prices', function () {
    $paid = Plan::where('is_public', true)->where('is_active', true)->where('price_minor', '>', 0)->orderBy('sort')->first();
    expect($paid)->not->toBeNull();
    $paid->forceFill(['price_minor' => 123_400])->save();

    $html = $this->get('/landing3')->assertOk()->getContent();
    expect($html)->toContain('<meta name="robots" content="noindex">')
        ->toContain('data-landing="3"')
        ->toContain('id="pricing"')
        ->toContain('1,234');

    // No public plans: no prices band (never made-up prices).
    DB::table('plans')->update(['is_public' => false]);
    expect($this->get('/landing3')->getContent())->not->toContain('id="pricing"');
});

it('is English only, whatever the site language, and puts the language back (owner, 2026-11-29)', function () {
    // Landing 3 is English only for now. Like Landing 2, it must render its own
    // language no matter the current site language, then restore it. Before the
    // fix the locale argument was dropped and the page was never pinned, so an
    // Amharic site language leaked Amharic pricing words into /landing3.
    $paid = Plan::where('is_public', true)->where('is_active', true)->where('price_minor', '>', 0)->orderBy('sort')->first();
    expect($paid)->not->toBeNull();
    $paid->forceFill(['price_minor' => 123_400, 'interval' => 'month'])->save();

    App::setLocale('am');
    $html = $this->get('/landing3')->assertOk()->getContent();
    // English per-suffix shows; the Amharic one ('/ በወር') must not leak in.
    expect($html)->toContain(__('landing.pricing.per.month', [], 'en'))
        ->not->toContain(__('landing.pricing.per.month', [], 'am'));
    // The page puts the language back after itself.
    expect(App::getLocale())->toBe('am');
    App::setLocale('en');
});

it('keeps the current home page until the Super Admin picks Landing 3, and switches back', function () {
    // Default home is Landing 1, not Landing 3.
    expect($this->get('/')->assertOk()->getContent())->not->toContain('data-landing="3"');

    $admin = superAdmin();
    $this->actingAs($admin)->putJson(p('settings'), ['home_design' => 'landing3'], idem())->assertOk()
        ->assertJsonPath('data.home_design', 'landing3');

    $home = $this->get('/')->assertOk()->getContent();
    // Now the home page is Landing 3, and it is indexable (no noindex).
    expect($home)->toContain('data-landing="3"')
        ->not->toContain('<meta name="robots" content="noindex">');
    // The preview address itself stays noindex.
    expect($this->get('/landing3')->getContent())->toContain('content="noindex"');

    // Switch back: no longer Landing 3.
    $this->actingAs($admin)->putJson(p('settings'), ['home_design' => 'landing1'], idem())->assertOk();
    expect($this->get('/')->getContent())->not->toContain('data-landing="3"');
});
