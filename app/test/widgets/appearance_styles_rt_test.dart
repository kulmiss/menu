// Appearance → Menu style knows R · Burger & Pizza, S · Injera & Tibs and
// T · Juice & Drinks (website QUESTIONS #243, TenantAppearance::ART_STYLES):
// their real names (not "burger"), "Menu direction" and the pictures switch,
// as in M–Q.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:menu_admin/app/router.dart';

import 'flows.dart';

const _labels = ['R · Burger & Pizza', 'S · Injera & Tibs', 'T · Juice & Drinks'];
const _deco = "Show the style's pictures and icons";

Future<Finder> _show(WidgetTester tester, Finder f) async {
  final list = find.byWidgetPredicate((w) => w is Scrollable && w.axisDirection == AxisDirection.down).first;
  await tester.scrollUntilVisible(f, 250, scrollable: list);
  await tester.pumpAndSettle();
  return f;
}

void main() {
  testWidgets('a restaurant on style S sees its name, Menu direction and the pictures switch, and saves them', (tester) async {
    final api = restaurantServer()
      ..json('GET restaurant/7/appearance', {
        'data': {
          'style': 'injera',
          'styles': ['grid', 'burger', 'injera', 'juice'],
          'primary_color': '#0F766E',
          'font': 'system',
          'menu_direction': 'auto',
          'show_decoration': true,
          'logo': null,
          'cover': null,
        },
      })
      ..on('PUT restaurant/7/appearance', (c) => (200, {'data': c.body}));
    final c = await startApp(tester, api, token: 'tok');
    c.read(routerProvider).push('/r/7/appearance');
    await tester.pumpAndSettle();

    for (final label in _labels) {
      expect(find.widgetWithText(ChoiceChip, label), findsOneWidget, reason: label);
    }
    expect(find.widgetWithText(ChoiceChip, 'injera'), findsNothing);
    expect(tester.widget<ChoiceChip>(find.widgetWithText(ChoiceChip, 'S · Injera & Tibs')).selected, isTrue);
    expect(find.text('Menu direction'), findsOneWidget);
    final sw = await _show(tester, find.widgetWithText(SwitchListTile, _deco));
    expect(tester.widget<SwitchListTile>(sw).value, isTrue);
    await tester.tap(sw);
    await tester.pump();

    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();
    final body = api.called('PUT', 'restaurant/7/appearance').single.body;
    expect(body['style'], 'injera');
    expect(body['show_decoration'], isFalse);
  });

  testWidgets('R–T show a lock when the plan does not include them', (tester) async {
    final api = restaurantServer()
      ..json('GET restaurant/7/appearance', {
        'data': {
          'style': 'grid',
          'styles': ['grid'],
          'primary_color': '#0F766E',
          'font': 'system',
          'logo': null,
          'cover': null,
        },
      });
    final c = await startApp(tester, api, token: 'tok');
    c.read(routerProvider).push('/r/7/appearance');
    await tester.pumpAndSettle();
    for (final label in _labels) {
      final chip = await _show(tester, find.widgetWithText(ChoiceChip, label));
      expect(tester.widget<ChoiceChip>(chip).avatar, isNotNull, reason: label);
    }
  });
}
