/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Editorial page renderer for vNext topics using componentv2 primitives,
 * inline V2RichText term tooltips, and pure SVG diagrams.
 */

import React, { useEffect, useState } from 'react';
import {
  VNextDiagramKey,
  VNextPageDefinition,
  VNextRichSectionKey,
} from '../../../modules/outbox-next/types';
import { outboxTopicData } from '../../../data/outboxModuleData';
import {
  V2CaseStudiesView,
  V2DecisionsAndInvariants,
  V2FailureMatrix,
  V2PlanAndRoadmapView,
  V2QuizPanel,
} from '../sections/V2RichBlocks';
import {
  V2CodeFrame,
  V2GlossaryTerm,
  V2MetricStrip,
  V2RichText,
  V2SectionHeader,
  V2SplitCanvas,
  V2StepRail,
  V2VerdictBar,
} from '../primitives';
import {
  V2SampleFlowDiagram,
} from '../diagrams';
import {
  IsoContextDiagram,
  IsoDualWriteDiagram,
  IsoEvolutionDiagram,
  IsoFailureRecoveryDiagram,
  IsoOutboxCoreDiagram,
  IsoProductionGuardDiagram,
} from '../iso-engine';

interface V2PageRendererProps {
  page: VNextPageDefinition;
  glossary?: Record<string, V2GlossaryTerm>;
  isDark?: boolean;
}

function renderDiagram(diagramKey: VNextDiagramKey | undefined, isDark: boolean) {
  switch (diagramKey) {
    case 'context':
      return <IsoContextDiagram isDark={isDark} />;
    case 'dual-write':
      return <IsoDualWriteDiagram isDark={isDark} />;
    case 'evolution':
      return <IsoEvolutionDiagram isDark={isDark} />;
    case 'outbox-core':
      return <IsoOutboxCoreDiagram isDark={isDark} />;
    case 'production-guards':
      return <IsoProductionGuardDiagram isDark={isDark} />;
    case 'failure-recovery':
      return <IsoFailureRecoveryDiagram isDark={isDark} />;
    case 'sample':
    default:
      return <V2SampleFlowDiagram isDark={isDark} />;
  }
}

function renderRichSection(key: VNextRichSectionKey | undefined) {
  switch (key) {
    case 'failure-matrix':
      return (
        <V2FailureMatrix
          groups={outboxTopicData.evolution.failureMatrices ?? []}
        />
      );
    case 'decisions-invariants':
      return (
        <V2DecisionsAndInvariants
          decisions={outboxTopicData.evolution.approvedDecisions ?? []}
          invariants={outboxTopicData.mentalModel.invariants}
        />
      );
    case 'case-studies':
      return <V2CaseStudiesView caseStudies={outboxTopicData.caseStudies} />;
    case 'plan-roadmap':
      return (
        <V2PlanAndRoadmapView
          phases={outboxTopicData.implementationPlan ?? []}
          roadmap={outboxTopicData.roadmap}
        />
      );
    case 'quizzes':
      return <V2QuizPanel quizzes={outboxTopicData.quizzes} />;
    default:
      return null;
  }
}

export const V2PageRenderer: React.FC<V2PageRendererProps> = ({
  page,
  glossary,
  isDark = true,
}) => {
  const [activeBlockId, setActiveBlockId] = useState<string>(page.blocks[0]?.id ?? '');
  const [activeCodeTabId, setActiveCodeTabId] = useState<string>(
    page.codeTabs?.[0]?.id ?? ''
  );

  useEffect(() => {
    setActiveBlockId(page.blocks[0]?.id ?? '');
    setActiveCodeTabId(page.codeTabs?.[0]?.id ?? '');
  }, [page.id, page.blocks, page.codeTabs]);

  const activeBlock =
    page.blocks.find((b) => b.id === activeBlockId) ?? page.blocks[0] ?? null;
  const activeCodeTab =
    page.codeTabs?.find((t) => t.id === activeCodeTabId) ?? page.codeTabs?.[0] ?? null;

  /* ------------------------------------------------------------------------ */
  /* LAYOUT: STAGE (Diagram-first + supporting strip + verdict)               */
  /* ------------------------------------------------------------------------ */
  if (page.layout === 'stage') {
    return (
      <div className="flex flex-col gap-7">
        <V2SectionHeader
          index={page.order}
          kicker={page.eyebrow}
          title={page.title}
          lead={undefined}
        />
        <p
          className="text-sm sm:text-[15px] leading-[1.7] max-w-3xl -mt-3"
          style={{ color: 'var(--vnext-ink-secondary)' }}
        >
          <V2RichText text={page.summary} glossary={glossary} />
        </p>

        {renderDiagram(page.diagramKey, isDark)}

        {page.blocks.length > 0 && (
          <div
            className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x"
            style={{
              borderTop: '1px solid var(--vnext-border-subtle)',
              borderBottom: '1px solid var(--vnext-border-subtle)',
              borderColor: 'var(--vnext-border-subtle)',
            }}
          >
            {page.blocks.map((block) => (
              <div
                key={block.id}
                className="py-5 md:px-5 first:md:pl-0 last:md:pr-0 space-y-2"
                style={{ borderColor: 'var(--vnext-border-subtle)' }}
              >
                <span
                  className="vnext-mono text-[11px] font-bold uppercase tracking-wider block"
                  style={{
                    color:
                      block.tone === 'danger'
                        ? 'var(--vnext-sem-danger)'
                        : block.tone === 'success'
                        ? 'var(--vnext-sem-success)'
                        : block.tone === 'warn'
                        ? 'var(--vnext-sem-warn)'
                        : 'var(--vnext-accent)',
                  }}
                >
                  {block.label}
                </span>
                <h3
                  className="text-sm sm:text-base font-bold leading-snug"
                  style={{ color: 'var(--vnext-ink-primary)' }}
                >
                  {block.title}
                </h3>
                <p
                  className="text-xs sm:text-sm leading-[1.68]"
                  style={{ color: 'var(--vnext-ink-secondary)' }}
                >
                  <V2RichText text={block.description} glossary={glossary} />
                </p>
              </div>
            ))}
          </div>
        )}

        {page.verdict && (
          <V2VerdictBar
            label={page.verdict.label}
            tone={page.verdict.tone ?? 'accent'}
            message={
              <V2RichText text={page.verdict.message} glossary={glossary} />
            }
          />
        )}

        {renderRichSection(page.richSectionKey)}
      </div>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* LAYOUT: SPLIT (Comparison table + 2-column hairline breakdown)           */
  /* ------------------------------------------------------------------------ */
  if (page.layout === 'split') {
    const leftBlock = page.blocks[0];
    const rightBlock = page.blocks[1];

    return (
      <div className="flex flex-col gap-7">
        <V2SectionHeader
          index={page.order}
          kicker={page.eyebrow}
          title={page.title}
        />
        <p
          className="text-sm sm:text-[15px] leading-[1.7] max-w-3xl -mt-3"
          style={{ color: 'var(--vnext-ink-secondary)' }}
        >
          <V2RichText text={page.summary} glossary={glossary} />
        </p>

        {page.comparisonTable && (
          <div
            className="overflow-x-auto"
            style={{
              borderTop: '1px solid var(--vnext-border-subtle)',
              borderBottom: '1px solid var(--vnext-border-subtle)',
            }}
          >
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <caption className="sr-only">{page.comparisonTable.caption}</caption>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--vnext-border-strong)' }}>
                  <th
                    scope="col"
                    className="py-3 pr-4 vnext-mono text-[11px] uppercase tracking-wider font-bold"
                    style={{ color: 'var(--vnext-ink-muted)' }}
                  >
                    {page.comparisonTable.columns[0]}
                  </th>
                  <th
                    scope="col"
                    className="py-3 px-4 font-bold"
                    style={{ color: 'var(--vnext-accent)' }}
                  >
                    <V2RichText text={page.comparisonTable.columns[1]} glossary={glossary} />
                  </th>
                  <th
                    scope="col"
                    className="py-3 pl-4 font-bold"
                    style={{ color: 'var(--vnext-ink-primary)' }}
                  >
                    <V2RichText text={page.comparisonTable.columns[2]} glossary={glossary} />
                  </th>
                </tr>
              </thead>
              <tbody>
                {page.comparisonTable.rows.map((row) => (
                  <tr
                    key={row[0]}
                    style={{ borderBottom: '1px solid var(--vnext-border-subtle)' }}
                    className="last:border-b-0 align-top"
                  >
                    <th
                      scope="row"
                      className="py-3.5 pr-4 font-semibold whitespace-nowrap"
                      style={{ color: 'var(--vnext-ink-primary)' }}
                    >
                      {row[0]}
                    </th>
                    <td
                      className="py-3.5 px-4 leading-relaxed"
                      style={{ color: 'var(--vnext-ink-secondary)' }}
                    >
                      <V2RichText text={row[1]} glossary={glossary} />
                    </td>
                    <td
                      className="py-3.5 pl-4 leading-relaxed"
                      style={{ color: 'var(--vnext-ink-secondary)' }}
                    >
                      <V2RichText text={row[2]} glossary={glossary} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {leftBlock && rightBlock && (
          <V2SplitCanvas
            ratio="6/6"
            left={
              <div className="space-y-3">
                <span
                  className="vnext-mono text-[11px] font-bold uppercase tracking-wider block"
                  style={{ color: 'var(--vnext-sem-danger)' }}
                >
                  {leftBlock.label}
                </span>
                <h2 className="text-lg font-bold" style={{ color: 'var(--vnext-ink-primary)' }}>
                  {leftBlock.title}
                </h2>
                <p
                  className="text-sm leading-[1.72]"
                  style={{ color: 'var(--vnext-ink-secondary)' }}
                >
                  <V2RichText text={leftBlock.description} glossary={glossary} />
                </p>
              </div>
            }
            right={
              <div className="space-y-3">
                <span
                  className="vnext-mono text-[11px] font-bold uppercase tracking-wider block"
                  style={{ color: 'var(--vnext-sem-success)' }}
                >
                  {rightBlock.label}
                </span>
                <h2 className="text-lg font-bold" style={{ color: 'var(--vnext-ink-primary)' }}>
                  {rightBlock.title}
                </h2>
                <p
                  className="text-sm leading-[1.72]"
                  style={{ color: 'var(--vnext-ink-secondary)' }}
                >
                  <V2RichText text={rightBlock.description} glossary={glossary} />
                </p>
              </div>
            }
          />
        )}

        {page.verdict && (
          <V2VerdictBar
            label={page.verdict.label}
            tone={page.verdict.tone ?? 'accent'}
            message={<V2RichText text={page.verdict.message} glossary={glossary} />}
          />
        )}

        {renderRichSection(page.richSectionKey)}
      </div>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* LAYOUT: CODE (Multi-tab code walkthrough: 7/5 split)                     */
  /* ------------------------------------------------------------------------ */
  if (page.layout === 'code' && page.codeTabs && page.codeTabs.length > 0 && activeCodeTab) {
    return (
      <div className="flex flex-col gap-6">
        <V2SectionHeader
          index={page.order}
          kicker={page.eyebrow}
          title={page.title}
        />
        <p
          className="text-sm sm:text-[15px] leading-[1.7] max-w-3xl -mt-3"
          style={{ color: 'var(--vnext-ink-secondary)' }}
        >
          <V2RichText text={page.summary} glossary={glossary} />
        </p>

        <V2StepRail
          orientation="horizontal"
          activeId={activeCodeTab.id}
          onSelect={setActiveCodeTabId}
          items={page.codeTabs.map((tab, idx) => ({
            id: tab.id,
            index: `0${idx + 1}`,
            title: tab.label.replace(/^\d+\s*·\s*/, ''),
          }))}
        />

        <V2SplitCanvas
          ratio="7/5"
          left={
            <V2CodeFrame
              filename={activeCodeTab.filename}
              language={activeCodeTab.language}
              code={activeCodeTab.code}
              highlightLines={activeCodeTab.highlightLines}
            />
          }
          right={
            <div className="space-y-6">
              {activeCodeTab.notes.map((note, idx) => (
                <div key={note.label} className="space-y-1.5">
                  <span
                    className="vnext-mono text-[11px] font-bold uppercase tracking-wider block"
                    style={{ color: 'var(--vnext-accent)' }}
                  >
                    0{idx + 1} · {note.label}
                  </span>
                  <h3 className="text-base font-bold" style={{ color: 'var(--vnext-ink-primary)' }}>
                    {note.title}
                  </h3>
                  <p
                    className="text-sm leading-[1.7]"
                    style={{ color: 'var(--vnext-ink-secondary)' }}
                  >
                    <V2RichText text={note.description} glossary={glossary} />
                  </p>
                </div>
              ))}
            </div>
          }
        />

        {renderRichSection(page.richSectionKey)}
      </div>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* LAYOUT: OVERVIEW (Asymmetric 5/7 vertical step rail + focused detail)    */
  /* ------------------------------------------------------------------------ */
  return (
    <div className="flex flex-col gap-7">
      <V2SectionHeader
        index={page.order}
        kicker={page.eyebrow}
        title={page.title}
      />
      <p
        className="text-sm sm:text-[15px] leading-[1.7] max-w-3xl -mt-3"
        style={{ color: 'var(--vnext-ink-secondary)' }}
      >
        <V2RichText text={page.summary} glossary={glossary} />
      </p>

      {page.diagramKey && renderDiagram(page.diagramKey, isDark)}

      {page.blocks.length > 0 && (
        <V2SplitCanvas
          ratio="5/7"
          left={
            <V2StepRail
              orientation="vertical"
              activeId={activeBlock?.id ?? ''}
              onSelect={setActiveBlockId}
              items={page.blocks.map((b, idx) => ({
                id: b.id,
                index: `0${idx + 1}`,
                title: b.title,
                caption: b.label,
              }))}
            />
          }
          right={
            activeBlock ? (
              <div className="flex flex-col justify-between gap-6 h-full">
                <div className="space-y-4">
                  <span
                    className="vnext-mono text-[11px] font-bold uppercase tracking-wider block"
                    style={{ color: 'var(--vnext-accent)' }}
                  >
                    {activeBlock.label}
                  </span>
                  <h2
                    className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug"
                    style={{ color: 'var(--vnext-ink-primary)' }}
                  >
                    {activeBlock.title}
                  </h2>
                  <p
                    className="text-sm sm:text-[15px] leading-[1.75]"
                    style={{ color: 'var(--vnext-ink-secondary)' }}
                  >
                    <V2RichText text={activeBlock.description} glossary={glossary} />
                  </p>
                  {activeBlock.secondaryDetail && (
                    <p
                      className="text-sm sm:text-[15px] leading-[1.75] pt-3"
                      style={{
                        borderTop: '1px solid var(--vnext-border-subtle)',
                        color: 'var(--vnext-ink-primary)',
                      }}
                    >
                      <V2RichText text={activeBlock.secondaryDetail} glossary={glossary} />
                    </p>
                  )}
                </div>

                {page.verdict && (
                  <V2VerdictBar
                    label={page.verdict.label}
                    tone={page.verdict.tone ?? 'accent'}
                    message={<V2RichText text={page.verdict.message} glossary={glossary} />}
                  />
                )}
              </div>
            ) : (
              <V2MetricStrip items={[]} />
            )
          }
        />
      )}

      {renderRichSection(page.richSectionKey)}
    </div>
  );
};
