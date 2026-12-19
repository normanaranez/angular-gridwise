# Saved Views

A view is a named config. Users can save the current layout as a view, then switch, rename, duplicate, delete or make one the default, from the **Views** tab of the sidebar (turn it on with `[sidebar]="{ views: true }"`). Views you pass to the `views` input are read-only.

<gw-example name="SavedViews"></gw-example>

<gw-props-table of="GridView"></gw-props-table>

Views are stored with the same storage adapter as the config, under `${storageKey}:views`.
