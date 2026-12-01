// Leaving a screen must dispose the TextEditingControllers it owns, or they
// leak (with their listeners) for the rest of the session. A disposed
// ChangeNotifier throws a FlutterError when a listener is added, so that is how
// we prove the controllers were disposed. Fails before the dispose() fix.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:menu_admin/app/router.dart';

import 'flows.dart';

void main() {
  testWidgets('Profile screen disposes its text controllers when left', (tester) async {
    final api = restaurantServer();
    final c = await startApp(tester, api, token: 'tok');
    c.read(routerProvider).push('/account');
    await tester.pumpAndSettle();

    // The two fields on the profile screen (name, e-mail).
    final controllers = tester.widgetList<EditableText>(find.byType(EditableText)).map((e) => e.controller).toList();
    expect(controllers, isNotEmpty, reason: 'the profile screen shows the name and e-mail fields');

    c.read(routerProvider).pop(); // leave the screen -> State.dispose()
    await tester.pumpAndSettle();

    for (final controller in controllers) {
      expect(() => controller.addListener(() {}), throwsFlutterError, reason: 'each controller must be disposed when the screen is left');
    }
    expect(tester.takeException(), isNull);
  });
}
