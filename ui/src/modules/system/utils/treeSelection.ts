export type TreeSelectionId = string | number;

export interface TreeSelectionNode {
  id: TreeSelectionId;
  disabled?: boolean;
  children?: TreeSelectionNode[];
}

interface TreeSelectionEntry {
  id: TreeSelectionId;
  node: TreeSelectionNode;
  parentKey?: string;
}

interface TreeSelectionState {
  entries: TreeSelectionEntry[];
  entryByKey: Map<string, TreeSelectionEntry>;
  childrenByKey: Map<string, string[]>;
}

export function normalizeTreeSelection(
  selection: TreeSelectionId[],
  nodes: TreeSelectionNode[]
): TreeSelectionId[] {
  const state = createTreeSelectionState(nodes);
  const selected = createSelectionMap(selection, state);

  for (const id of selection) {
    const entry = state.entryByKey.get(toSelectionKey(id));
    if (!entry) continue;

    collectAncestorKeys(entry, state).forEach(key => {
      const ancestor = state.entryByKey.get(key);
      if (ancestor) selected.set(key, ancestor.id);
    });
  }

  return orderSelection(selected, state);
}

export function toggleTreeSelection(
  selection: TreeSelectionId[],
  node: TreeSelectionNode,
  checked: boolean,
  nodes: TreeSelectionNode[]
): TreeSelectionId[] {
  const state = createTreeSelectionState(nodes);
  const selected = createSelectionMap(normalizeTreeSelection(selection, nodes), state);
  const affectedKeys = new Set(collectSelectableNodeKeys(node));

  if (checked) {
    affectedKeys.forEach(key => {
      const entry = state.entryByKey.get(key);
      if (entry) selected.set(key, entry.id);
    });

    return normalizeTreeSelection([...selected.values()], nodes);
  }

  affectedKeys.forEach(key => selected.delete(key));

  const target = state.entryByKey.get(toSelectionKey(node.id));
  if (target) {
    collectAncestorKeys(target, state).forEach(key => {
      if (!hasSelectedDescendant(key, selected, state)) {
        selected.delete(key);
      }
    });
  }

  return normalizeTreeSelection([...selected.values()], nodes);
}

export function selectAllTreeSelection(nodes: TreeSelectionNode[]): TreeSelectionId[] {
  return createTreeSelectionState(nodes)
    .entries
    .filter(entry => !entry.node.disabled)
    .map(entry => entry.id);
}

function createTreeSelectionState(nodes: TreeSelectionNode[]): TreeSelectionState {
  const entries: TreeSelectionEntry[] = [];
  const entryByKey = new Map<string, TreeSelectionEntry>();
  const childrenByKey = new Map<string, string[]>();

  function walk(source: TreeSelectionNode[], parentKey?: string) {
    source.forEach(node => {
      const key = toSelectionKey(node.id);
      const entry: TreeSelectionEntry = { id: node.id, node, parentKey };
      entries.push(entry);
      entryByKey.set(key, entry);

      if (parentKey) {
        const children = childrenByKey.get(parentKey) ?? [];
        children.push(key);
        childrenByKey.set(parentKey, children);
      }

      walk(node.children ?? [], key);
    });
  }

  walk(nodes);

  return { entries, entryByKey, childrenByKey };
}

function createSelectionMap(selection: TreeSelectionId[], state: TreeSelectionState) {
  const selected = new Map<string, TreeSelectionId>();

  selection.forEach(id => {
    const key = toSelectionKey(id);
    selected.set(key, state.entryByKey.get(key)?.id ?? id);
  });

  return selected;
}

function collectAncestorKeys(entry: TreeSelectionEntry, state: TreeSelectionState): string[] {
  const keys: string[] = [];
  let parentKey = entry.parentKey;

  while (parentKey) {
    keys.push(parentKey);
    parentKey = state.entryByKey.get(parentKey)?.parentKey;
  }

  return keys;
}

function collectSelectableNodeKeys(node: TreeSelectionNode): string[] {
  return [
    ...(node.disabled ? [] : [toSelectionKey(node.id)]),
    ...(node.children ?? []).flatMap(child => collectSelectableNodeKeys(child))
  ];
}

function hasSelectedDescendant(
  parentKey: string,
  selected: Map<string, TreeSelectionId>,
  state: TreeSelectionState
) {
  const stack = [...(state.childrenByKey.get(parentKey) ?? [])];

  while (stack.length) {
    const key = stack.pop();
    if (!key) continue;
    if (selected.has(key)) return true;
    stack.push(...(state.childrenByKey.get(key) ?? []));
  }

  return false;
}

function orderSelection(selected: Map<string, TreeSelectionId>, state: TreeSelectionState) {
  const knownIds = state.entries
    .filter(entry => selected.has(toSelectionKey(entry.id)))
    .map(entry => entry.id);
  const knownKeys = new Set(knownIds.map(toSelectionKey));
  const unknownIds = [...selected.entries()]
    .filter(([key]) => !knownKeys.has(key))
    .map(([, id]) => id);

  return [...knownIds, ...unknownIds];
}

function toSelectionKey(id: TreeSelectionId) {
  return String(id);
}
