# @formancy/health-questionnaire

A formancy form as a Structured Data Capture (SDC) 4.0.0 Questionnaire for
the HL7® FHIR® standard, R4 4.0.1: one item per field, with its key as the
linkId, its texts in the form's default language and translated into the
languages the host asks for; and a submission of it as a
QuestionnaireResponse to that Questionnaire. What a resource cannot say as
the form or the submission says it is refused, naming where, and the whole
export with it: never a part of one. No framework, no Node, no network.
Decisions
[0006](../../docs/decisions/0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md)
and
[0007](../../docs/decisions/0007-a-formancy-submission-is-a-questionnaireresponse-of-the-same-mapping-refused-whole-where-an-answer-cannot-be-one.md)
say why each part is as it is, and what it costs.

```ts
import { writeJson } from '@formancy/health-core'
import { toQuestionnaire } from '@formancy/health-questionnaire'

const result = toQuestionnaire(form, {
  base: 'https://forms.example.ch/fhir', // a name, never fetched
  version: '3', // the number formancy published this version as
  status: 'active',
  languages: ['de-CH', 'fr', 'it'],
})

if (result.ok) send(writeJson(result.questionnaire))
else for (const refusal of result.refusals) log(refusal.rule, refusal.path, refusal.language)
```

The form is read through `@formancy/spec` 0.17.0, as formancy defines it:
a spec version this package does not map (it maps the 1 to 7 that
release reads, and formancy's admin writes 7 into every form it makes)
is refused first and alone; so is one whose objects and lists stand more than a
hundred deep, a field in more than forty-eight groups, as `depth`; and a form
formancy's own validator refuses is refused at each of its errors' paths,
an unknown name replaced by the index it stands at
([0051](../../docs/decisions/0051-a-refusal-path-of-text-that-is-not-fhir-json-keeps-no-unknown-name.md)). How
many fields a form has is not bounded: a host that takes forms from strangers
bounds their size before it exports one
([0049](../../docs/decisions/0049-a-form-past-a-hundred-levels-and-an-attachment-that-carries-one-pdf-and-names-another-are-refused.md)).
A refusal is health-core's `Refusal`: a `rule`
(`version`, `depth`, `invalid`, `unmapped`, `missing`, or a primitive's, such as
`range`), a `path` from `form` or `context` (`form.model.fields[2].step`),
the `language` a text is missing in, and a message made of those and never
of a value. Every refusal is returned at once.

## What the host supplies

| `context` | Becomes |
| --- | --- |
| `base` | `Questionnaire.url`: the base, `/Questionnaire/` and the form's id; and, under that url, each choice field's code system, `<url>/<field key>` |
| `version` | `Questionnaire.version`, with the version algorithm `integer`, which SDC's sdc-2 asks for beside a version: the number formancy's server published this version as, as text or a bigint. Absent, there is neither |
| `status` | `Questionnaire.status`: `draft`, `active`, `retired` or `unknown` |
| `languages` | a translation of every text into each, beside the form's default language; each a BCP 47 tag in its canonical case, `de-CH` and never `de-ch` or `de_CH`, as health-core's `language()` holds it, and so must the form's default locale be, which becomes `Questionnaire.language` |
| `observations` | the fields whose answers are observations, by key: `item.code`, SDC's `observationExtract` and category, R4's `questionnaire-unit`, and the claim to SDC's profile of that extraction ([The observations](#the-observations)) |

Nothing is made here: no id, no date, no publisher. The same form and
context give the same resource, and `writeJson` the same bytes. A member
the context does not name -- a publisher, a title -- is refused as
`unmapped` at the context, its name not repeated, and a context that is
no object as `absent`, by health-core's `known`
([0009](../../docs/decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)).

## The mapping

| formancy | Questionnaire item |
| --- | --- |
| `text`, `textarea`, `hidden` | `string`, `text`, `string` with `questionnaire-hidden` |
| `number` | `integer` when its step is one from a whole minimum; `decimal` without a step; refused with any other step |
| `checkbox` | `boolean` |
| `select`, `radio`; `selectboxes` | `choice` with a coding per option, its value the code and its label the display; `selectboxes` repeats |
| `date`, `time`, `datetime` | `date`, `time` (a minute, `HH:MM:00`), `dateTime` (UTC, as formancy stores it) |
| `static` | `display` |
| `group`, `page`; `repeater` | `group`; `repeater` repeats |
| `signature`, `ranking`, `matrix`, `richtext`, `file` | refused in version 1 |

Beside its type: `required` is `required`, except on a checkbox (a consent
gate only a tick satisfies, where R4 takes false for an answer), a group, a
page and a static text, where it is refused. `maxLength` is `maxLength`;
`minLength`, `min`, `max`, `earliest` and `latest` are R4's `minLength`,
`minValue` and `maxValue` extensions; `maxItems` is `questionnaire-maxOccurs`, and
`minItems` above zero `questionnaire-minOccurs` on a required item, refused
on another. A repeater's `minItems` is not `questionnaire-minOccurs`, which
the HL7 validator counts against each row's answers, so that no response
would validate: one, on a required repeater, is what `required` says
already, and one above is refused. `pattern`, `format` and `mask` are
refused. A select's or a list of ticks' `optionsSource` is the item's
`answerValueSet`, `<base>/ValueSet/<source>`, and an answer, a default
or a rule's literal a coding of `<base>/CodeSystem/<source>`, its code
the value, with no display: the host publishes both, nothing here
fetches either, and whether a code is a member is the source's to say.
From spec version 7 on, an `optionsReads` beside it is refused, by name:
SDC narrows a list by other answers only by an expression
([0028](../../docs/decisions/0028-a-list-of-options-from-a-source-is-r4s-answervalueset-under-the-hosts-base-and-the-answers-a-source-is-told-are-refused.md)).
A time's or an instant's `precision`, from version 6 on, is the width
its bounds, default, rule literals and answers are read at, by
formancy's own `temporalShapeRegExp`, and written as they are, a
fraction digit for digit; another width is refused as `grammar`, and
a time's precision of 1 to 9, since the HL7 validator refuses every time
with a fraction. The item says nothing of the width
([0027](../../docs/decisions/0027-a-times-or-an-instants-precision-is-the-width-its-values-are-written-at-and-a-time-with-a-fraction-is-refused.md)).
A field's help text, its `description` from version 5 on, is a help
item: a `display` item claiming R4's item control `help`, linkId the
key and `.help`, translated as a label is, in the field's own item --
first in a group's, a page's or a repeater's. R4 shows it when a person
asks for help, where formancy draws it under the question; a static
text's is refused, since a display item holds no item
([0023](../../docs/decisions/0023-a-fields-help-text-is-a-help-item-in-the-item-it-explains.md)).
A text's, a long text's or a number's example answer, its `placeholder`
from version 5 on, is R4's `entryFormat` extension, translated on its
value, and never an `initial`: a box left empty under one is unanswered
([0024](../../docs/decisions/0024-a-fields-example-answer-is-r4s-entryformat-translated-and-never-an-answer.md)).
A field's default, from version 5 on, is what its item starts with,
written as the answer it is: `initial` of the item's type, or a
choice's options `initialSelected`. It is refused where the same answer
would be -- no option, past a bound, a day the calendar lacks -- and on
a computed field; a submission is never filled from it
([0025](../../docs/decisions/0025-a-fields-default-is-what-its-item-starts-with-written-as-the-answer-it-is.md)).
An option of a list of ticks chosen alone, `exclusive`, carries R4's
`questionnaire-optionExclusive`, and a submission or a default holding
it beside another tick is refused at the list, as `option`
([0026](../../docs/decisions/0026-an-option-chosen-alone-is-r4s-optionexclusive-and-an-answer-holding-it-beside-another-is-refused.md)).
A whole-number bound past R4's 32 bits is refused, never wrapped.

Rules: a `visible` rule is `enableWhen` where its CEL is a comparison of a
field at the top of the form, before the item, with a literal -- `==`,
`!=`, a list holding a value, a chain of those joined by one of `&&` or
`||`, or one ordering alone. An ordering is written with its unanswered
case, since formancy shows a field whose rule cannot evaluate, and so is a
`!=`, which formancy holds for an unanswered field and the validator does
not; under `&&` a `!=` is refused, since its unanswered case cannot be
nested there. A number literal keeps
its digits, and one of more than fifteen significant digits is refused,
since CEL compares the double nearest it and R4 the digits. A `skip` rule is the
page's `enableWhen`, negated, with the same refusals: a list holding a
value, negated, is refused. A comparison with a text of nothing but
whitespace is refused, since formancy shows what it enables and the
response, reading formancy's "no answer", never writes such a text. A
`computed` field is `readOnly`, and never a `calculatedExpression`; on a
field a visible rule can hide it is refused, as `clearOnHide: false` is
there, since formancy 0.6.0 computed the field while it was hidden and
kept the value; 0.15.0 no longer does, and the refusal stands until a
decision maps it. Every other rule, and every other expression, is refused,
version 7's `suggest` and `offered` rules and its `hasRole` among them: no
FHIRPath is written anywhere.

Not carried, because they say how a form looks and not what it collects:
widgets, layouts, a datagrid's columns, a repeater's button labels, an
option's picture; and from version 5 on, an `autocomplete` purpose, a
`shuffle` and an option's `keepPlace`, a number's `grouping` and
`decimals`. Nor `renamedFrom`. A translation is R4's `translation`
extension on the text's element; a text missing in a language asked for is
refused. The form's title is a plain string in `@formancy/spec` 0.17.0 and
is written untranslated.

## The answers

```ts
import { writeJson } from '@formancy/health-core'
import { toQuestionnaireResponse } from '@formancy/health-questionnaire'

const result = toQuestionnaireResponse(form, engine.value(), {
  questionnaire: context, // what toQuestionnaire was given for this form
  status: 'completed',
  authored: '2026-10-17T10:00:00+02:00', // the host's clock, never read here
  subject: { reference: 'Patient/7' }, // a name, never an address
})

if (result.ok) send(writeJson(result.questionnaireResponse))
else for (const refusal of result.refusals) log(refusal.rule, refusal.path)
```

The answers are formancy's submission, the value its engine holds: a
group's answers in an object under its key, a repeater's rows in a list,
each with formancy's `_id`, a page's beside it. The response is walked from
the Questionnaire's own items, so its linkIds, nesting, types, options and
conditions are the Questionnaire's; a form `toQuestionnaire` refuses
refuses its answers with the same refusals.

| `context` | Becomes |
| --- | --- |
| `questionnaire` | `QuestionnaireResponse.questionnaire`: `url\|version` of the Questionnaire `toQuestionnaire` writes with it, or its url alone when it has no version |
| `status` | `in-progress`, `completed`, `amended`, `entered-in-error` or `stopped`; a completed or amended response must answer every enabled required item |
| `authored` | a FHIR dateTime, with its zone where it has a time |
| `subject`, `author`, `source` | references by name, `Patient/7` or a `urn:uuid:`, never an absolute URL; an author or a source of a type R4 allows there |
| `profiles` | `meta.profile`, after SDC's: canonicals the response claims beside it, each a uri, each once -- a country's response profile, such as CH ORF's, which the validator holds a response to only when it claims it |

The SDC QuestionnaireResponse profile, `sdc-questionnaireresponse|4.0.0`,
is claimed with a subject and a versioned Questionnaire, where it
validates; the host's `profiles` are claimed after it, or alone where it
is not
([0009](../../docs/decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md));
any other response is plain R4. No id, identifier, item text or
narrative is written: an item's text is the Questionnaire's. A member of
the context, of its `questionnaire` or of a reference it does not name
-- an `encounter`, a `basedOn`, a reference's display -- is refused as
`unmapped` where it stands, its name not repeated, and a context that is
no object as `absent`, as `toQuestionnaire` refuses its context's.

| formancy holds | The response writes |
| --- | --- |
| a text, a textarea's, a hidden field's | `valueString`, as it is |
| a number | `valueDecimal`, the shortest text that reads back as the double formancy holds, `-0` included; on an integer item `valueInteger`, refused unless whole and within 32 bits |
| a checkbox's true or false | `valueBoolean` |
| a select's, a radio's value; checkboxes' ticks | `valueCoding`, the Questionnaire's option's system, code and display, without its translations; a tick each, in formancy's order |
| a date, a time, a date and time | `valueDate`; `valueTime`, `HH:MM:00`; `valueDateTime`, in UTC |
| a group's object; a repeater's rows; a page's fields | the item's items; an item per row, of the repeater's linkId; the page's items |

**A number answer is exactly the double formancy holds.** formancy stores
a JSON number, so `70.50` typed is 70.5 before this package sees it; what
is written reads back as the same double, with no digit added or lost, and
not the text a person typed.

**No answer** is formancy's own: absent, null, a text of nothing but
whitespace, an empty list. Such an item is not written, nor a group, a page
or a row with nothing answered in it; a checkbox left false is answered
false. **A value on a disabled item**, read as the validator reads the
Questionnaire's enableWhen: on a page a skip rule walks past, formancy's
engine keeps it, its submission leaves it out from 0.15.0 on, and it is
left out here; on an item a visible rule hides, formancy clears it when
the rule hides it, and 0.15.0 removes one set while it is hidden, so one
there was set by a host or under an older release, and is refused, as
`disabled`. A text answer is written as
formancy holds it: leading or trailing whitespace, and a line break in a
`text` field's answer, which is a `string` item, are kept, and the
validator warns of each, quoting the answer in the first warning.

Refused, every one at once, at a path from `answers` and never quoting a
value: `answer-type`, a value of another type than its item's -- formancy's
engine accepts `'abc'` in a number field with no bound, `42` in a text
field, `'yes'` in a checkbox; `option`, a value no option has, or a tick
twice; `bound`, past `min`, `max`, `earliest`, `latest`, `minLength`,
`maxLength`, `minItems` or `maxItems`; `unknown`, a name the form gives no
answer, refused at the object that holds it and never repeated;
`disabled`; `required`; `reference`; and a primitive's `grammar`,
`calendar` or `range` -- a fraction on an integer item, which formancy's
step admits within its tolerance, a date the calendar lacks, a whole
number past 32 bits. A text holding a character no resource can carry -- a
control character but the tab and the line breaks, half a surrogate pair --
is `grammar` too, in an answer and in the form's own texts, and never
cleaned: take it out where the person sees it
([0045](../../docs/decisions/0045-a-forms-texts-and-a-persons-answers-hold-only-characters-a-resource-can-carry.md)).

## The observations

`toObservations(form, answers, context, response)` takes the answers that are
observations out of the response the first three make, one Observation each
([0043](../../docs/decisions/0043-the-answers-a-host-says-are-observations-are-taken-out-of-a-completed-response-each-by-its-code-and-in-its-unit.md)).

| An Observation's | Is |
| --- | --- |
| `status` | `final`: only a `completed` response has any |
| `category`, `code` | the definition's |
| `subject`, `performer` | the response's subject, which it needs, and its author, where it has one |
| `effectiveDateTime`, `issued` | when the response was authored; `issued` only where that is a moment and not a day |
| `value[x]` | the answer: a number a Quantity in its unit, a choice a CodeableConcept of the form's own code, a date a dateTime of that day |
| `derivedFrom` | the response, by the name the host gives it |
| `component` | of a group named with its components, one for each, and then no `value[x]`; one without a value has a `dataAbsentReason`: `unknown` where nobody answered it, `not-asked` where a rule hid it or the form computed none |

A definition is `{ code: [{ system, code, display? }], category?, unit?: { code, text } }`,
the unit in UCUM, and a count's `1`. Refused, each at its place: a number
without a unit, whole or not (`absent`); a unit on what is no number; a field
with a default, at the default, since a submission does not say whether anybody
answered it; and a group or a page without components, a static text, a field
in a repeater and one the form does not have, all `unmapped` at the
definition -- a key the form does not have, at the object that holds it,
without the name
([0051](../../docs/decisions/0051-a-refusal-path-of-text-that-is-not-fhir-json-keeps-no-unknown-name.md)).
Definitions that name no field are refused as `absent`, and so is
a context without any, by `toObservations` alone: ask it only of a form that
has observations. The response has to be completed, of a subject, and authored
on a day.

A blood pressure is one Observation of two numbers, and so is any group that is
one finding. Name the group, and in `components` the fields inside it
([0046](../../docs/decisions/0046-a-group-the-host-names-with-its-components-is-one-observation.md)):

```ts
const observations = {
  pressure: {
    code: [{ system: 'http://loinc.org', code: '85354-9', display: 'Blood pressure panel with all children optional' }],
    category: 'vital-signs',
    components: {
      systolic: { code: [{ system: 'http://loinc.org', code: '8480-6', display: 'Systolic blood pressure' }], unit: { code: 'mm[Hg]', text: 'mmHg' } },
      diastolic: { code: [{ system: 'http://loinc.org', code: '8462-4', display: 'Diastolic blood pressure' }], unit: { code: 'mm[Hg]', text: 'mmHg' } },
    },
  },
} as const
```

Where a person answered none of them there is no Observation, whatever the form
computed. A component has no category of its own, takes one answer, has a code no
other of the group has, and stands inside its group, with no other named group
between, and in no repeater. Another field of the group may be an observation of
its own, and needs its own category where the group has one. Definitions are
plain data: an instance of a class is refused as `not-data`.

The codes are the host's, and so is whether the question asks for what they
say, in that unit, about now, and about the response's subject: nothing here
looks one up. Do not name a field your application fills in from an Observation
it has, which would come out as a new one. The codes are in the Questionnaire,
so name the fields before a version is published, or with the next.

## What it does not prove

That a Questionnaire or a response conforms is the validator gate's to say
(0005), and it says it of the Questionnaires this package makes of the
corpus's synthetic forms, and of the responses it makes of the corpus's
synthetic submissions, each against its Questionnaire: SDC 4.0.0 on R4
4.0.1, the HL7 FHIR validator 7.0.2, offline. Every corpus response is
complete: an incomplete one is a warning the gate cannot register by
linkId, and is judged nowhere.
Offline, a translation's language is not checked there at all, the
Questionnaire's own only as far as the validator's built-in reading of a
tag goes, and the code systems of the options not at all; a tag here is
held to its form, and an unregistered one, such as `zz`, is exported and
refused by the validator.

The form is read with formancy's validator, and not with its engine,
which this package does not depend on: a form the engine would refuse to
build -- a field keyed with a word CEL reserves, such as `if` or `int`, read
by a rule -- is exported all the same, though formancy's publish gate,
by `@formancy/core`'s own account of `engineRefusal`, 0.6.0's and
0.15.0's alike, refuses it.
Nothing here checks that a form computes no clinical result: a
customer's form is the customer's (plan 15.2).

HL7, FHIR and the FHIR [FLAME DESIGN] are the registered trademarks of
Health Level Seven International and their use does not constitute
endorsement by HL7.

Source-available, not open source: see [`LICENSE.md`](../../LICENSE.md).
