import { useTranslation } from "react-i18next";
import { useCallback, useMemo, useState } from "react";
import { FlatList, View, useWindowDimensions } from "react-native";
import {
  Button,
  Choice,
  Field,
  Label,
  Notice,
  NumberField,
  Panel,
  Row,
  Select,
  Sheet,
  Text,
  Tip,
} from "../ui";
import { Intro } from "../Intro";
import { DraftNotice } from "../DraftNotice";
import { Reveal } from "../motion";
import { AskForMore, isAboutLimits } from "../AskForMore";
import i18n from "@/i18n";
import { useKeepDraft } from "@/lib/drafts";
import { saveTextFile } from "@/lib/files";
import {
  DEFAULT_SETTINGS,
  type ScenarioSettings,
  buildScenario,
} from "@/lib/scenario/build";
import { type CitySize, resizeCity, sizeOf } from "@/lib/scenario/resize";
import { settingsOf, shufflePart } from "@/lib/scenario/shuffle";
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
import { OpenFile } from "./OpenFile";
import { ItemRow, PlacePanel } from "./PlacePanel";
import { RandomPanel } from "./RandomPanel";
import { ScenarioMap } from "./ScenarioMap";
import { Failed } from "@/components/Toasts";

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
  /** Begins where a new one is drawn */
  isNew?: boolean;
  saving: boolean;
  saveError?: Error | null;
  /** `forget` is for when it was really saved */
  onSave: (draft: Draft, forget: () => void) => void;
}

type Tab = "map" | "random" | "items" | "problems";
const MAX_UNDO = 50;
const PAGE = 50;

export function ScenarioEditor({
  id,
  version,
  initial: saved,
  restored,
  isNew = false,
  saving,
  saveError,
  onSave,
}: ScenarioEditorProps) {
  const { t } = useTranslation();
  const wide = useIsWide();
  const screen = useWindowDimensions();
  // It can be read again meanwhile, which changes nothing here
  const [initial] = useState(saved);
  const start = restored ?? initial;
  const [name, setName] = useState(start.name);
  const [description, setDescription] = useState(start.description);
  const [content, setContent] = useState(start.content);
  const [showsRestored, setShowsRestored] = useState(!!restored);
  const [past, setPast] = useState<Scenario[]>([]);
  const [tab, setTab] = useState<Tab>(isNew && !restored ? "random" : "map");
  const [opening, setOpening] = useState(false);
  const [settings, setSettings] = useState(() =>
    isNew && !restored ? DEFAULT_SETTINGS : settingsOf(start.content)
  );
  /** The last one drawn. While it is the one open, there is nothing made by hand */
  const [drawn, setDrawn] = useState<Scenario | null>(
    isNew && !restored ? start.content : null
  );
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
  const isDrawn = content === drawn;
  const draw = (next: ScenarioSettings) => {
    const city = buildScenario(next);
    setSettings(next);
    setDrawn(city);
    change(city);
  };
  /** Many answers change in a row, and going back is to before the first */
  const redraw = (next: ScenarioSettings) => {
    if (!past.length) return draw(next);
    const city = buildScenario(next);
    setSettings(next);
    setDrawn(city);
    setContent(city);
  };
  /** Its size and what it had before, so that growing it back brings it back */
  const [resized, setResized] = useState<{
    from: Scenario;
    to: Scenario;
  } | null>(null);
  const isResized = content === resized?.to;
  const size = useMemo(() => sizeOf(content), [content]);
  const resize = (next: CitySize) => {
    const from = isResized ? resized.from : content;
    const to = resizeCity(from, next);
    if (!isResized) change(to);
    else setContent(to);
    setResized({ from, to });
    setPlace(null);
    setSettings({ ...settings, ...next });
  };
  const newSeed = () => 1 + Math.floor(Math.random() * 4294967295);

  const changed =
    name !== initial.name ||
    description !== initial.description ||
    content !== initial.content;
  const draft = useMemo(
    () => (changed ? { name, description, content } : null),
    [changed, name, description, content]
  );
  const { forget, isKept } = useKeepDraft(`scenario.${id}`, version, draft);
  const discard = () => {
    setShowsRestored(false);
    setName(initial.name);
    setDescription(initial.description);
    setContent(initial.content);
    setPast([]);
    if (isNew) {
      setDrawn(initial.content);
      setSettings(DEFAULT_SETTINGS);
    }
  };
  const download = () =>
    saveTextFile(
      `${name.trim().replace(/[^\p{L}\d]+/gu, "-") || "scenario"}.json`,
      JSON.stringify(content, null, 2)
    );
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
  const map = (
    <ScenarioMap
      scenario={content}
      chosenPlace={place}
      onChoosePlace={setPlace}
      onSelect={select}
      zoom={!wide}
      height={wide ? undefined : Math.max(280, screen.height * 0.45)}
    />
  );
  const placePanel = place && (
    <PlacePanel
      showsTitle={wide}
      scenario={content}
      at={place}
      onChange={change}
      onOpen={open}
    />
  );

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
          <Row wrap>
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
              icon="download"
              label={t("editor.download")}
              onPress={download}
            />
            <Button
              iconOnly
              icon="folder"
              label={t("editor.openFile")}
              onPress={() => setOpening(true)}
            />
          </Row>
        </View>
        <Failed error={saveError} />
        <Reveal open={changed && isKept !== null} gap={10}>
          <Text kind="small" tone={isKept ? "muted" : "late"}>
            {isKept ? t("editor.kept") : t("editor.notKept")}
          </Text>
        </Reveal>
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
              { value: "random", label: t("random.tab") },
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
        {wide && <Tip about={tab === "problems" ? "problems" : "mapHelp"} />}
      </Row>

      {tab === "map" && (
        <>
          <Intro id="editor">{t("editor.intro")}</Intro>
          <View style={{ flexDirection: wide ? "row" : "column", gap: 12 }}>
            <Panel style={{ flex: wide ? 1 : undefined, minWidth: 0 }}>
              {size && (
                <CitySizeFields size={size} wide={wide} onChange={resize} />
              )}
              <Reveal open={isResized && hasLess(size, resized.from)} gap={10}>
                <Text kind="small" tone="muted">
                  {t("editor.movedCloser")}
                </Text>
              </Reveal>
              {map}
            </Panel>
            {wide && (
              <View style={{ width: 320 }}>
                <Panel>
                  {place ? (
                    placePanel
                  ) : (
                    <>
                      <Label kind="heading" tip="place">
                        {t("editor.noPlace")}
                      </Label>
                      <Text tone="muted">{t("editor.tapPlace")}</Text>
                    </>
                  )}
                </Panel>
              </View>
            )}
          </View>
        </>
      )}
      {tab === "random" && (
        <View style={{ flexDirection: wide ? "row" : "column", gap: 12 }}>
          {!wide && <Panel>{map}</Panel>}
          <View style={{ width: wide ? 360 : undefined, gap: 12 }}>
            <RandomPanel
              scenario={content}
              settings={settings}
              isDrawn={isDrawn}
              onSettings={(next) =>
                isDrawn ? redraw(next) : setSettings(next)
              }
              onDraw={() => draw({ ...settings, seed: newSeed() })}
              onShuffle={(part) =>
                change(
                  shufflePart(content, part, settings, createRandom(newSeed()))
                )
              }
            />
          </View>
          {wide && (
            <Panel style={{ flex: 1, minWidth: 0, alignSelf: "flex-start" }}>
              {map}
            </Panel>
          )}
        </View>
      )}
      {!wide && place && !editing && (
        <Sheet
          open
          title={t("editor.place", { at: place.join(", ") })}
          onClose={() => setPlace(null)}
        >
          {placePanel}
        </Sheet>
      )}
      <Sheet
        open={opening}
        title={t("editor.openFile")}
        onClose={() => setOpening(false)}
      >
        <Text tone="muted">{t("editor.openFileText")}</Text>
        <OpenFile
          onReady={(fileName, city) => {
            setOpening(false);
            change(city);
            setSettings(settingsOf(city));
            if (isNew && name === initial.name) setName(fileName);
            setTab("map");
          }}
        />
      </Sheet>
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

const MOST_PLACES = 10;

const hasLess = (size: CitySize | null, before: Scenario): boolean => {
  const was = sizeOf(before);
  return (
    !!size && !!was && (size.columns < was.columns || size.rows < was.rows)
  );
};

/** Files can have more places than what can be asked for here */
function CitySizeFields({
  size,
  wide,
  onChange,
}: {
  size: CitySize;
  wide: boolean;
  onChange: (size: CitySize) => void;
}) {
  const { t } = useTranslation();
  const column = { flex: wide ? 1 : undefined };
  return (
    <View
      style={{ flexDirection: wide ? "row" : "column", gap: wide ? 24 : 8 }}
    >
      <View style={column}>
        <NumberField
          label={t("setup.across")}
          tip="place"
          value={size.columns}
          onChange={(columns) => onChange({ ...size, columns })}
          min={1}
          max={Math.max(MOST_PLACES, size.columns)}
        />
      </View>
      <View style={column}>
        <NumberField
          label={t("setup.down")}
          value={size.rows}
          onChange={(rows) => onChange({ ...size, rows })}
          min={1}
          max={Math.max(MOST_PLACES, size.rows)}
        />
      </View>
    </View>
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
  // A file can have others, which keep the name they have in EdgeSimPy
  const nameOf = (type: string) =>
    i18n.exists(`editor.types.${type}`)
      ? t(`editor.types.${type}` as "editor.types.User")
      : type;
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
      <Text tone="muted">{t("editor.everything")}</Text>
      <Select
        label={t("editor.type")}
        value={type}
        onChange={(next) => {
          setType(next);
          setShown(PAGE);
        }}
        options={types.map((value) => ({
          value,
          label: `${nameOf(value)} (${scenario[value].length})`,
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
            title={`${nameOf(type)} ${item.attributes.id}`}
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
