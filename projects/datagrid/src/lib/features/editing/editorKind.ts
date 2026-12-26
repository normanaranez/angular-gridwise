import type { Type } from '@angular/core';
import type { EditorKind as CoreEditorKind } from '@gridwise/core';

/** A column's editor: a built-in one, or the app's own Angular component. */
export type EditorKind = CoreEditorKind<Type<unknown>>;
