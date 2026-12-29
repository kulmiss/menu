// A restaurant whose main language is not English (e.g. Amharic): the app
// edits menu text in that language, like the website (frontend menu/text.ts
// tr). It used to fill the fields with the English text and save it as the
// main language, so a dish saved for a new price lost its Amharic name.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:menu_admin/app/router.dart';

import '../helpers/fake_api.dart';
import 'flows.dart';

Map<String, dynamic> _amharicMe() {
  final me = meJson();
  final tenant = ((me['data'] as Map)['tenants'] as List).first as Map;
  tenant['default_locale'] = 'am';
  return me;
}

FakeApi _server() => restaurantServer()
  ..json('GET me', _amharicMe())
  ..json('GET restaurant/7/items/41', {
    'data': {
      ...dish(),
      'name': {'am': 'ስፕሪስ', 'en': 'Spris'},
      'description': {'am': 'የተደራረበ ጭማቂ', 'en': 'Layered juice'},
      'variants': [
        {
          'id': 7,
          'name': {'am': 'ትንሽ', 'en': 'Small'},
          'price_minor': 6000,
        },
      ],
      'price_minor': null,
    },
  });

void main() {
  testWidgets('dish editor: shows and keeps the main-language text; English stays English', (tester) async {
    final api = _server();
    final c = await startApp(tester, api, token: 'tok');
    c.read(routerProvider).push('/r/7/dishes/41');
    await tester.pumpAndSettle();

    expect(find.widgetWithText(TextFormField, 'ስፕሪስ'), findsOneWidget);
    expect(find.widgetWithText(TextFormField, 'Spris'), findsNothing);

    await tester.enterText(find.widgetWithText(TextFormField, '60'), '65');
    await tester.tap(find.byKey(const Key('saveDish')));
    await tester.pumpAndSettle();

    final body = api.called('PATCH', 'restaurant/7/items/41').single.body;
    expect(body['name'], {'am': 'ስፕሪስ', 'en': 'Spris'});
    expect(body['description'], {'am': 'የተደራረበ ጭማቂ', 'en': 'Layered juice'});
    expect((body['variants'] as List).single, {
      'id': 7,
      'name': {'am': 'ትንሽ', 'en': 'Small'},
      'price_minor': 6500,
    });
  });

  testWidgets('Restaurant info: description and address are edited in the main language', (tester) async {
    final api = _server()
      ..json('GET restaurant/7/profile', {
        'data': {
          'description': {'am': 'የቤተሰብ ካፌ', 'en': 'A family cafe'},
          'address': {'am': 'ቦሌ', 'en': 'Bole'},
          'socials': {},
        },
      })
      ..json('GET restaurant/7/hours', {'data': []})
      ..json('GET restaurant/7/closures', {'data': []})
      ..on('PUT restaurant/7/profile', (c) => (200, {'data': c.body}));
    final c = await startApp(tester, api, token: 'tok');
    c.read(routerProvider).push('/r/7/info');
    await tester.pumpAndSettle();
    expect(find.widgetWithText(TextField, 'የቤተሰብ ካፌ'), findsOneWidget);

    final save = find.widgetWithText(FilledButton, 'Save');
    final list = find.byWidgetPredicate((w) => w is Scrollable && w.axisDirection == AxisDirection.down).first;
    await tester.scrollUntilVisible(save, 300, scrollable: list);
    await tester.pumpAndSettle();
    await tester.tap(save);
    await tester.pumpAndSettle();
    final body = api.called('PUT', 'restaurant/7/profile').single.body;
    expect(body['description'], {'am': 'የቤተሰብ ካፌ', 'en': 'A family cafe'});
    expect(body['address'], {'am': 'ቦሌ', 'en': 'Bole'});
  });
}
