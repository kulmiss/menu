// A controller made for a dialog must be disposed when the dialog closes — but
// not before its close animation finishes, or an autofocus field's caret
// callback crashes on the disposed controller. DisposeOnPop handles that; this
// test opens the new-QR dialog, closes it, and checks the controller is both
// disposed (adding a listener throws) and caused no exception on the way out.
// Fails before DisposeOnPop (the controller was never disposed).
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:menu_admin/app/router.dart';

import 'flows.dart';

void main() {
  testWidgets('New-QR dialog disposes its controller when closed', (tester) async {
    final api = restaurantServer()..json('GET restaurant/7/qr-codes', {'data': []});
    final c = await startApp(tester, api, token: 'tok');
    c.read(routerProvider).push('/r/7/qr');
    await tester.pumpAndSettle();

    await tester.tap(find.byType(FloatingActionButton));
    await tester.pumpAndSettle();
    final controller = tester.widgetList<EditableText>(find.byType(EditableText)).last.controller;

    await tester.tapAt(const Offset(10, 10)); // tap the scrim to close the dialog
    await tester.pumpAndSettle(); // let the close animation finish so DisposeOnPop runs

    expect(() => controller.addListener(() {}), throwsFlutterError, reason: 'the dialog controller must be disposed once the dialog closes');
    expect(tester.takeException(), isNull);
  });
}
