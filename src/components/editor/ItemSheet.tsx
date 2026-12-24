import { useTranslation } from "react-i18next";
import { ReactNode, useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import {
  Button,
  Choice,
  Field,
  Icon,
  Label,
  Notice,
  Row,
  Select,
  Sheet,
  Text,
  Tip,
  Toggle,
} from "../ui";
import { quoteInfinity, wrongShape } from "@/lib/scenario/json";
import {
  Item,
  Reference,
  Scenario,
  isReference,
  itemsOf,
  ref,
} from "@/lib/scenario/types";
import { Term, explainField } from "@/lib/glossary";
import { font, useTheme } from "@/lib/theme";

interface ItemSheetProps {
  type: string;
  item: Item;
  scenario: Scenario;
  onSave: (item: Item) => void;
  onRemove: () => void;
  onClose: () => void;
  /** Shown above the form. May change the place and route of the item. */
  children?: ReactNode;
}

/** Longer lists, such as the route of a user, are easier to change as JSON. */
const MAX_LISTED = 12;

const asLabel = (key: string) => {
  const words = key
    .replace(/^_/, "")
    .replace(/_/g, " ")
    .replace(
      /\b(cpu|sla|id|url)(s?)\b/g,
      (_, word, plural) => word.toUpperCase() + plural
    );
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export function ItemSheet({
  type,
  item,
  scenario,
  onSave,
  onRemove,
  onClose,
  children,
}: ItemSheetProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(item);
  const [view, setView] = useState<"form" | "json">("form");
  const [json, setJson] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Keeps other unsaved changes when only the place or route changed outside
  useEffect(() => {
    const { coordinates, coordinates_trace: route } = item.attributes;
    if (!route) return;
    setDraft((current) => ({
      attributes: {
        ...current.attributes,
        coordinates,
        coordinates_trace: route,
      },
      relationships: {
        ...current.relationships,
        base_station: item.relationships.base_station,
      },
    }));
  }, [item]);

  const readJson = (): Item | null => {
    try {
      const parsed = JSON.parse(quoteInfinity(json));
      if (parsed?.attributes?.id !== item.attributes.id) {
        setError(t("item.keepId", { id: item.attributes.id }));
        return null;
      }
      const next = { ...parsed, relationships: parsed.relationships ?? {} };
      const wrong = wrongShape(type, next);
      if (wrong) {
        setError(wrong);
        return null;
      }
      return next;
    } catch {
      setError(t("item.notJson"));
      return null;
    }
  };

  const changeView = (next: "form" | "json") => {
    if (next === view) return;
    setError(null);
    if (next === "json") setJson(JSON.stringify(draft, null, 2));
    else {
      const parsed = readJson();
      if (!parsed) return;
      setDraft(parsed);
    }
    setView(next);
  };

  const save = () => {
    const result = view === "json" ? readJson() : draft;
    if (result) onSave(result);
  };

  const { id, ...attributes } = draft.attributes;
  return (
    <Sheet
      open
      title={`${type} ${id}`}
      onClose={onClose}
      scrolls={false}
      footer={
        <Row style={{ justifyContent: "space-between" }}>
          <Button
            kind="danger"
            icon="trash-2"
            label={t("common.remove")}
            onPress={onRemove}
          />
          <Button kind="main" label={t("item.saveChanges")} onPress={save} />
        </Row>
      }
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: 12 }}
      >
        <Choice
          options={[
            { value: "form", label: t("item.form") },
            { value: "json", label: "JSON" },
          ]}
          value={view}
          onChange={changeView}
        />
        {error && <Notice>{error}</Notice>}
        {view === "json" ? (
          <Field
            label={t("item.asJson")}
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            value={json}
            onChangeText={setJson}
            style={{ minHeight: 320, textAlignVertical: "top", fontSize: 13 }}
          />
        ) : (
          <>
            {children}
            <Entries
              value={attributes}
              scenario={scenario}
              onChange={(value) =>
                setDraft({ ...draft, attributes: { id, ...value } })
              }
            />
            <Group title={t("item.connections")}>
              <Entries
                value={draft.relationships}
                scenario={scenario}
                onChange={(relationships) =>
                  setDraft({ ...draft, relationships })
                }
              />
            </Group>
          </>
        )}
      </ScrollView>
    </Sheet>
  );
}

function Group({
  title,
  tip,
  children,
}: {
  title: string;
  tip?: Term;
  children: ReactNode;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderWidth: 1, borderColor: theme.line, borderRadius: 6 }}>
      <Row style={{ paddingRight: 12 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(!open)}
          style={{
            flex: 1,
            minHeight: 38,
            paddingHorizontal: 12,
            justifyContent: "center",
          }}
        >
          <Row>
            <Icon name={open ? "chevron-down" : "chevron-right"} />
            <Text kind="strong">{title}</Text>
          </Row>
        </Pressable>
        {tip && <Tip about={tip} />}
      </Row>
      {open && (
        <View style={{ padding: 12, paddingTop: 4, gap: 12 }}>{children}</View>
      )}
    </View>
  );
}

function Entries({
  value,
  scenario,
  onChange,
}: {
  value: Record<string, any>;
  scenario: Scenario;
  onChange: (value: Record<string, any>) => void;
}) {
  const { t } = useTranslation();
  const entries = Object.entries(value);
  if (!entries.length) return <Text tone="muted">{t("item.nothingHere")}</Text>;
  return (
    <>
      {entries.map(([key, entry]) => (
        <Entry
          key={key}
          label={explainField(key)?.title ?? asLabel(key)}
          tip={explainField(key)}
          value={entry}
          scenario={scenario}
          onChange={(next) => onChange({ ...value, [key]: next })}
        />
      ))}
    </>
  );
}

function Entry({
  label,
  tip,
  value,
  scenario,
  onChange,
}: {
  label: string;
  tip?: Term;
  value: any;
  scenario: Scenario;
  onChange: (value: any) => void;
}) {
  const { t } = useTranslation();
  if (typeof value === "boolean") {
    return <Toggle label={label} tip={tip} value={value} onChange={onChange} />;
  }
  if (typeof value === "number") {
    return (
      <NumberEntry label={label} tip={tip} value={value} onChange={onChange} />
    );
  }
  if (typeof value === "string") {
    return (
      <Field
        label={label}
        tip={tip}
        value={value}
        autoCapitalize="none"
        onChangeText={onChange}
      />
    );
  }
  if (isReference(value)) {
    return (
      <ReferenceEntry
        label={label}
        tip={tip}
        value={value}
        scenario={scenario}
        onChange={onChange}
      />
    );
  }
  if (Array.isArray(value)) {
    if (value.length > MAX_LISTED) {
      return (
        <View>
          <Label kind="strong" tip={tip}>
            {label}
          </Label>
          <Text tone="muted">
            {t("item.entries", { amount: value.length })}
          </Text>
        </View>
      );
    }
    return (
      <Group title={`${label} (${value.length})`} tip={tip}>
        {value.map((entry, index) => (
          <Entry
            key={index}
            label={String(index + 1)}
            value={entry}
            scenario={scenario}
            onChange={(next) =>
              onChange(value.map((other, i) => (i === index ? next : other)))
            }
          />
        ))}
        {!value.length && <Text tone="muted">{t("item.empty")}</Text>}
      </Group>
    );
  }
  if (value && typeof value === "object") {
    return (
      <Group title={label} tip={tip}>
        <Entries value={value} scenario={scenario} onChange={onChange} />
      </Group>
    );
  }
  return (
    <View>
      <Text kind="strong">{label}</Text>
      <Text tone="muted">{t("item.setInJson")}</Text>
    </View>
  );
}

function NumberEntry({
  label,
  tip,
  value,
  onChange,
}: {
  label: string;
  tip?: Term;
  value: number;
  onChange: (value: number) => void;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState(String(value));
  const valid = text.trim() !== "" && Number.isFinite(Number(text));
  // Follows changes made somewhere else, but not the "1." of someone writing "1.5"
  if (valid && Number(text) !== value) setText(String(value));
  return (
    <Field
      label={label}
      tip={tip}
      keyboardType="numeric"
      value={text}
      error={valid ? undefined : t("item.writeNumber")}
      onChangeText={(next) => {
        setText(next);
        if (next.trim() !== "" && Number.isFinite(Number(next))) {
          onChange(Number(next));
        }
      }}
      style={{ fontFamily: font.regular }}
    />
  );
}

function ReferenceEntry({
  label,
  tip,
  value,
  scenario,
  onChange,
}: {
  label: string;
  tip?: Term;
  value: Reference;
  scenario: Scenario;
  onChange: (value: Reference) => void;
}) {
  const { t } = useTranslation();
  const options = itemsOf(scenario, value.class).map(({ attributes }) => ({
    value: attributes.id,
    label: `${value.class} ${attributes.id}`,
  }));
  if (!options.length) {
    return (
      <Text tone="muted">
        {label}: {value.class} {value.id}
      </Text>
    );
  }
  return (
    <Select
      label={label}
      tip={tip}
      options={options}
      value={value.id}
      placeholder={t("item.missing", { item: `${value.class} ${value.id}` })}
      onChange={(id) => onChange(ref(value.class, id))}
    />
  );
}
