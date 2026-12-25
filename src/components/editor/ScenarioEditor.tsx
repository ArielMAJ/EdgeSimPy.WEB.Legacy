import { useTranslation } from "react-i18next";
import { useCallback, useMemo, useState } from "react";
import { FlatList, View } from "react-native";
import {
  Button,
  Choice,
  Field,
  Label,
  Notice,
  Panel,
  Row,
  Select,
  Text,
  Tip,
} from "../ui";
import { Intro } from "../Intro";
import { DraftNotice } from "../DraftNotice";
import { AskForMore, isAboutLimits } from "../AskForMore";
import { useKeepDraft } from "@/lib/drafts";
import { saveTextFile } from "@/lib/files";
import { createRandom } from "@/lib/scenario/random";
import {
  isWalking,
  moveUser,
  placesForUsers,
  removeItem,
  replaceItem,
  setMovement,
} from "@/lib/scenario/edit";
import {
  Item,
  Point,
  Scenario,
  findItem,
  itemsOf,
  samePoint,
} from "@/lib/scenario/types";
import { findProblems } from "@/lib/scenario/validate";
import { useIsWide } from "@/lib/theme";
import type { Selection } from "@/lib/trace";
import { ItemSheet } from "./ItemSheet";
import { ItemRow, PlacePanel } from "./PlacePanel";
import { ScenarioMap } from "./ScenarioMap";

export interface Draft {
  name: string;
  description: string;
  content: Scenario;
}

interface ScenarioEditorProps {
  /** What it is, to keep what wasn't saved */
  id: string;
  /** Changes when it is saved somewhere else */
  version: string;
  initial: Draft;
  /** What was changed before, and not saved */
  restored?: Draft | null;
  /** What to do when that isn't wanted. Without it, the saved one comes back */
  onDiscard?: () => void;
  saving: boolean;
  saveError?: Error | null;
  /** `forget` is for when it was really saved */
  onSave: (draft: Draft, forget: () => void) => void;
}

type Tab = "map" | "items" | "problems";
const MAX_UNDO = 50;
const PAGE = 50;

export function ScenarioEditor({
  id,
  version,
  initial: saved,
  restored,
  onDiscard,
  saving,
  saveError,
  onSave,
}: ScenarioEditorProps) {
  const { t } = useTranslation();
  const wide = useIsWide();
  // It can be read again meanwhile, which changes nothing here
  const [initial] = useState(saved);
  const start = restored ?? initial;
  const [name, setName] = useState(start.name);
  const [description, setDescription] = useState(start.description);
  const [content, setContent] = useState(start.content);
  const [showsRestored, setShowsRestored] = useState(!!restored);
  const [past, setPast] = useState<Scenario[]>([]);
  const [tab, setTab] = useState<Tab>("map");
  const [place, setPlace] = useState<Point | null>(null);
  const [editing, setEditing] = useState<{ type: string; id: number } | null>(
    null
  );
  const problems = useMemo(() => findProblems(content), [content]);
  const errors = problems.filter((problem) => problem.level === "error").length;

  const change = useCallback(
    (next: Scenario) => {
      if (next === content) return;
      setPast((current) => [...current.slice(-MAX_UNDO + 1), content]);
      setContent(next);
    },
    [content]
  );
  const changed =
    !!onDiscard ||
    name !== initial.name ||
    description !== initial.description ||
    content !== initial.content;
  const draft = useMemo(
    () => (changed ? { name, description, content } : null),
    [changed, name, description, content]
  );
  const forget = useKeepDraft(`scenario.${id}`, version, draft);
  const discard = () => {
    setShowsRestored(false);
    if (onDiscard) {
      forget();
      onDiscard();
      return;
    }
    setName(initial.name);
    setDescription(initial.description);
    setContent(initial.content);
    setPast([]);
  };
  const undo = () => {
    setContent(past[past.length - 1]);
    setPast(past.slice(0, -1));
  };
  const open = (type: string, id: number) => setEditing({ type, id });
  const select = (selection: Selection | null) => {
    if (!selection) return;
    const type = selection.kind === "server" ? "EdgeServer" : "User";
    const item = findItem(content, type, selection.id);
    if (item) setPlace(item.attributes.coordinates);
    open(type, selection.id);
  };
  const item = editing && findItem(content, editing.type, editing.id);

  return (
    <>
      <DraftNotice open={showsRestored} onDiscard={discard} />
      <Panel>
        <View
          style={{
            flexDirection: wide ? "row" : "column",
            alignItems: wide ? "flex-end" : undefined,
            gap: 10,
          }}
        >
          <View style={{ flex: wide ? 1 : undefined }}>
            <Field
              label={t("editor.name")}
              maxLength={120}
              value={name}
              onChangeText={setName}
            />
          </View>
          <View style={{ flex: wide ? 2 : undefined }}>
            <Field
              label={t("editor.description")}
              maxLength={2000}
              placeholder={t("editor.descriptionHint")}
              value={description}
              onChangeText={setDescription}
            />
          </View>
          <Row>
            <Button
              kind="main"
              icon="save"
              label={t("common.save")}
              disabled={!name.trim() || errors > 0}
              busy={saving}
              onPress={() => onSave({ name, description, content }, forget)}
            />
            <Button
              iconOnly
              icon="corner-up-left"
              label={t("common.undo")}
              disabled={!past.length}
              onPress={undo}
            />
            <Button
              iconOnly
              icon="download"
              label={t("editor.download")}
              onPress={() =>
                saveTextFile(
                  `${name.trim().replace(/[^\p{L}\d]+/gu, "-") || "scenario"}.json`,
                  JSON.stringify(content, null, 2)
                )
              }
            />
          </Row>
        </View>
        {saveError && <Notice>{saveError.message}</Notice>}
        {errors > 0 && (
          <Text kind="small" tone="danger">
            {t("editor.fixErrors", { count: errors })}
          </Text>
        )}
      </Panel>
      {isAboutLimits(saveError) && <AskForMore what="limits" />}

      <Row>
        <View style={{ flex: 1 }}>
          <Choice<Tab>
            options={[
              { value: "map", label: t("editor.map") },
              { value: "items", label: t("editor.list") },
              {
                value: "problems",
                label: problems.length
                  ? t("editor.problemsCount", { amount: problems.length })
                  : t("editor.problems"),
              },
            ]}
            value={tab}
            onChange={setTab}
          />
        </View>
        <Tip about={tab === "problems" ? "problems" : "mapHelp"} />
      </Row>

      {tab === "map" && (
        <>
          <Intro id="editor">{t("editor.intro")}</Intro>
          <View style={{ flexDirection: wide ? "row" : "column", gap: 12 }}>
            <Panel style={{ flex: wide ? 1 : undefined, minWidth: 0 }}>
              <ScenarioMap
                scenario={content}
                chosenPlace={place}
                onChoosePlace={setPlace}
                onSelect={select}
              />
            </Panel>
            {(place || wide) && (
              <View style={{ width: wide ? 320 : undefined }}>
                {place ? (
                  <PlacePanel
                    scenario={content}
                    at={place}
                    onChange={change}
                    onOpen={open}
                  />
                ) : (
                  <Panel>
                    <Label kind="heading" tip="place">
                      {t("editor.noPlace")}
                    </Label>
                    <Text tone="muted">{t("editor.tapPlace")}</Text>
                  </Panel>
                )}
              </View>
            )}
          </View>
        </>
      )}
      {tab === "items" && <Items scenario={content} onOpen={open} />}
      {tab === "problems" && (
        <Panel>
          {problems.length === 0 && <Text>{t("editor.noProblems")}</Text>}
          {problems.map((problem, index) => (
            <View key={index} style={{ gap: 8 }}>
              <Notice tone={problem.level === "error" ? "danger" : "late"}>
                {problem.message}
              </Notice>
              {problem.item && (
                <Row>
                  <Button
                    label={t("editor.open", {
                      item: `${problem.item.class} ${problem.item.id}`,
                    })}
                    onPress={() => open(problem.item!.class, problem.item!.id)}
                  />
                </Row>
              )}
            </View>
          ))}
        </Panel>
      )}

      {editing && item && (
        <ItemSheet
          key={`${editing.type}-${editing.id}`}
          type={editing.type}
          item={item}
          scenario={content}
          onClose={() => setEditing(null)}
          onSave={(next) => {
            change(replaceItem(content, editing.type, editing.id, next));
            setEditing(null);
          }}
          onRemove={() => {
            change(removeItem(content, editing.type, editing.id));
            setEditing(null);
          }}
        >
          {editing.type === "User" && (
            <UserMovement scenario={content} user={item} onChange={change} />
          )}
        </ItemSheet>
      )}
    </>
  );
}

function UserMovement({
  scenario,
  user,
  onChange,
}: {
  scenario: Scenario;
  user: Item;
  onChange: (scenario: Scenario) => void;
}) {
  const { t } = useTranslation();
  const { id, coordinates } = user.attributes;
  const places = placesForUsers(scenario);
  return (
    <>
      <Select
        label={t("editor.startsAt")}
        tip="place"
        value={places.findIndex((at) => samePoint(at, coordinates))}
        options={places.map((at, index) => ({
          value: index,
          label: t("editor.place", { at: at.join(", ") }),
        }))}
        onChange={(index) => onChange(moveUser(scenario, id, places[index]))}
      />
      <Choice
        label={t("editor.during")}
        tip="walking"
        value={isWalking(user) ? "walks" : "stays"}
        options={[
          { value: "stays", label: t("editor.staysThere") },
          { value: "walks", label: t("editor.walksAround") },
        ]}
        onChange={(value) =>
          onChange(
            setMovement(scenario, id, value === "walks", createRandom(id))
          )
        }
      />
    </>
  );
}

function Items({
  scenario,
  onOpen,
}: {
  scenario: Scenario;
  onOpen: (type: string, id: number) => void;
}) {
  const { t } = useTranslation();
  const types = Object.keys(scenario).filter((type) => scenario[type].length);
  const [type, setType] = useState(types.includes("User") ? "User" : types[0]);
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(PAGE);
  const found = itemsOf(scenario, type).filter((item) =>
    describe(item).toLowerCase().includes(search.trim().toLowerCase())
  );
  if (!type)
    return (
      <Panel>
        <Text>{t("editor.empty")}</Text>
      </Panel>
    );
  return (
    <Panel>
      <Select
        label={t("editor.type")}
        value={type}
        onChange={(next) => {
          setType(next);
          setShown(PAGE);
        }}
        options={types.map((value) => ({
          value,
          label: `${value} (${scenario[value].length})`,
        }))}
      />
      <Field
        label={t("common.search")}
        value={search}
        onChangeText={setSearch}
      />
      <FlatList
        scrollEnabled={false}
        data={found.slice(0, shown)}
        keyExtractor={(item) => String(item.attributes.id)}
        renderItem={({ item }) => (
          <ItemRow
            title={`${type} ${item.attributes.id}`}
            detail={describe(item)}
            onPress={() => onOpen(type, item.attributes.id)}
          />
        )}
        ListEmptyComponent={<Text tone="muted">{t("common.notFound")}</Text>}
      />
      {found.length > shown && (
        <Button
          label={t("editor.showMoreLeft", { left: found.length - shown })}
          onPress={() => setShown(shown + PAGE)}
        />
      )}
    </Panel>
  );
}

const describe = ({ attributes }: Item): string =>
  Object.entries(attributes)
    .filter(
      ([, value]) => typeof value === "number" || typeof value === "string"
    )
    .map(
      ([key, value]) =>
        `${key.replace(/_/g, " ")} ${String(value).slice(0, 24)}`
    )
    .join(", ");
