import { useEffect } from 'react';
import { FocusToolPanel } from '@/components/focus/FocusTool';
import { focusActions } from '@/components/focus/focusStore';

export function FocusWidget({ widgetId: _widgetId }: { widgetId: string }) {
  // End the focus session when the widget is removed or the user leaves the
  // whiteboard. Music stops and the Pomodoro timer resets to defaults.
  useEffect(() => {
    return () => { focusActions.endSession(); };
  }, []);

  return <FocusToolPanel />;
}
