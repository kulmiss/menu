// A price the app can't read the way the website does ("1,250", "1.2.3") is
// shown as an error and not saved — it used to be saved as Br 1.25, as no
// price, or as "same as menu" for a branch.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:menu_admin/app/router.dart';

import '../helpers/fake_api.dart';
import 'flows.dart';

const _error = 'Enter a price like 120 or 120.50.';

FakeApi _server() => restaurantServer()
  ..json('GET restaurant/7/items?sort=name&per=30&page=1', {
    'data': [
      {
        'id': 41,
        'name': {'en': 'Spris'},
        'category': {
          'name': {'en': 'Coffee'},
        },
        'price_minor': 9000,
        'variants': [],
        'is_sold_out': false,
        'is_visible': true,
      },
    ],
    'meta': {'page': 1, 'pages': 1},
  })
  ..json('PATCH restaurant/7/items/41/price', {'data': dish()})
  ..json('GET restaurant/7/branches', {
    'data': [
      {'id': 3, 'name': 'Bole', 'is_default': false, 'url': 'https://x/b'},
    ],
  })
  ..json('GET restaurant/7/branches/3/overrides', {'data': []})
  ..json('GET restaurant/7/branches/3/tables', {'data': []})
  ..json('GET restaurant/7/items?per=100&sort=category', {
    'data': [
      {
        'id': 41,
        'name': {'en': 'Spris'},
        'price_minor': 9000,
        'sizes': 0,
      },
    ],
  })
  ..on('PUT restaurant/7/branches/3/overrides', (c) => (200, {'data': []}));

void main() {
  for (final typed in ['1,250', '1.2.3']) {
    testWidgets('Dish editor: "$typed" is an error, not saved', (tester) async {
      final api = _server();
      await startApp(tester, api, token: 'tok');
      await tester.tap(find.text('Menu').first);
      await tester.pumpAndSettle();
      await tester.tap(find.text('Spris'));
      await tester.pumpAndSettle();
      await tester.enterText(find.byKey(const Key('dishPrice')), typed);
      await tester.tap(find.byKey(const Key('saveDish')));
      await tester.pumpAndSettle();
      expect(api.called('PATCH', 'restaurant/7/items/41'), isEmpty);
      expect(find.text(_error), findsOneWidget);
    });
  }

  testWidgets('Home › Change a price: "1,250" is an error, not Br 1.25', (tester) async {
    final api = _server();
    await startApp(tester, api, token: 'tok');
    await tester.tap(find.text('Change a price'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Spris'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextFormField), '1,250');
    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();
    expect(api.called('PATCH', 'restaurant/7/items/41/price'), isEmpty);
    expect(find.text(_error), findsOneWidget);
  });

  testWidgets('Branch price: "1,250" is an error and Save stays off; a good price saves', (tester) async {
    final api = _server();
    final c = await startApp(tester, api, token: 'tok');
    c.read(routerProvider).push('/r/7/branches/3');
    await tester.pumpAndSettle();
    await tester.tap(find.text('Spris'));
    await tester.pumpAndSettle();
    final field = find.widgetWithText(TextFormField, 'Price here');
    await tester.enterText(field, '1,250');
    await tester.pumpAndSettle();
    expect(find.text(_error), findsOneWidget);
    final save = find.widgetWithText(FilledButton, 'Save');
    expect(tester.widget<FilledButton>(save).onPressed, isNull);

    await tester.enterText(field, '125');
    await tester.pumpAndSettle();
    expect(find.text(_error), findsNothing);
    await tester.tap(save);
    await tester.pumpAndSettle();
    final rows = api.called('PUT', 'restaurant/7/branches/3/overrides').single.body['overrides'] as List;
    expect((rows.single as Map)['price_minor'], 12500);
  });

  testWidgets('Branch size price: "1,250" keeps its error after folding the dish, and Save stays off', (tester) async {
    final api = _server()
      ..json('GET restaurant/7/items?per=100&sort=category', {
        'data': [
          {
            'id': 41,
            'name': {'en': 'Spris'},
            'price_minor': null,
            'sizes': 2,
          },
        ],
      })
      ..json('GET restaurant/7/items/41', {
        'data': {
          ...dish(),
          'variants': [
            {
              'id': 7,
              'name': {'en': 'Small'},
              'price_minor': 6000,
            },
            {
              'id': 8,
              'name': {'en': 'Large'},
              'price_minor': 9000,
            },
          ],
        },
      });
    final c = await startApp(tester, api, token: 'tok');
    c.read(routerProvider).push('/r/7/branches/3');
    await tester.pumpAndSettle();
    await tester.tap(find.text('Spris'));
    await tester.pumpAndSettle();
    await tester.enterText(find.widgetWithText(TextFormField, 'Large'), '1,250');
    await tester.pumpAndSettle();
    expect(find.text(_error), findsOneWidget);
    final save = find.widgetWithText(FilledButton, 'Save');
    expect(tester.widget<FilledButton>(save).onPressed, isNull);

    await tester.tap(find.text('Spris')); // fold
    await tester.pumpAndSettle();
    expect(tester.widget<FilledButton>(save).onPressed, isNull);
    await tester.tap(find.text('Spris')); // open again
    await tester.pumpAndSettle();
    expect(find.text(_error), findsOneWidget);

    await tester.enterText(find.widgetWithText(TextFormField, 'Large'), '125,50');
    await tester.pumpAndSettle();
    await tester.tap(save);
    await tester.pumpAndSettle();
    final rows = api.called('PUT', 'restaurant/7/branches/3/overrides').single.body['overrides'] as List;
    expect((rows.single as Map)['sizes'], {'8': 12550});
  });
}
