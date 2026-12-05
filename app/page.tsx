'use client';

import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { BookOpen, FileText, ArrowUpRight } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarTrigger,
  SidebarFooter,
} from '@/components/ui/sidebar';
import catalog from '@/lib/catalog.generated.json';

const { documents } = catalog;
// The generated catalog is typed by hand: its shape depends on what sibling checkouts contain.
type SkillMap = {
  stages: { id: string; title: string; summary: string; skills: string[] }[];
  situations: { need: string; skills: string[]; after?: string }[];
  flows: { title: string; steps: string[][]; note?: string }[];
  next: Record<string, string[]>;
};
type RepositoryEntry = {
  name: string;
  short: string;
  available: boolean;
  skills: {
    name: string;
    description: string;
    invocation: string;
    origin: string;
    path: string;
    editPath: string;
  }[];
  skillMap?: SkillMap;
};
type Ticket = {
  id: string;
  repo: string;
  title: string;
  state: string;
  feature: string | null;
  featureRevision: number | null;
  criteria: string[];
  externalKey: string | null;
  blockedBy: string[];
};
const generated = catalog as unknown as {
  repositories: RepositoryEntry[];
  tickets?: Ticket[];
};
const repositories = generated.repositories;
const tickets = generated.tickets ?? [];
const specifications = documents.filter((document) => document.kind === 'spec');
const currentSpecifications = specifications.filter(
  (document) => document.status !== 'superseded',
);
const epics = documents.filter((document) => document.kind === 'epic');
const groups = [
  { key: 'epic', label: 'Epics' },
  { key: 'guide', label: 'Workspace guides' },
  { key: 'shared', label: 'Shared contracts' },
  { key: 'backend', label: 'Backend' },
  { key: 'frontend', label: 'Web & landing' },
  { key: 'mobile', label: 'Mobile' },
];
type Document = (typeof documents)[number];
// Owner repo -> its to-spec skill prefix. String() keeps the lookup typed when CI builds the catalog
// without sibling checkouts and `owner` is inferred as null.
const SKILL_PREFIX: Record<string, string> = { 'decoup-be': 'be', 'decoup-web': 'fe', 'decoup-mb': 'mb' };
type Repository = (typeof repositories)[number];

function Markdown({
  content,
  sourcePath,
}: {
  content: string;
  sourcePath?: string;
}) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      skipHtml
      components={{
        h1: ({ children }) => <h2>{children}</h2>,
        a: ({ href, children }) => {
          let destination = href;
          if (href && !/^(https?:|mailto:|#)/i.test(href)) {
            const resolved = new URL(
              href,
              'https://local.invalid/' + (sourcePath || ''),
            );
            const target = documents.find(
              (document) => '/' + document.path === resolved.pathname,
            );
            destination =
              resolved.origin === 'https://local.invalid' && target
                ? '?tab=delivery&doc=' + encodeURIComponent(target.id)
                : undefined;
          }
          return destination ? (
            <a href={destination}>{children}</a>
          ) : (
            <span>{children}</span>
          );
        },
        img: ({ alt }) => (
          <span>[Image: {alt || 'not loaded in the local reader'}]</span>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

function DocumentReader({ document }: { document: Document }) {
  return (
    <>
      <div className="document-heading">
        <div>
          <p className="eyebrow">
            {document.kind === 'guide'
              ? 'WORKSPACE GUIDE'
              : document.kind === 'epic'
                ? 'DELIVERY EPIC'
                : document.scope.toUpperCase() + ' FEATURE SPEC'}
          </p>
          <h1>{document.title}</h1>
          <p className="summary">{document.summary}</p>
          <div className="metadata">
            <span className="badge">{document.status}</span>
            <span>Revision {document.revision}</span>
            <span>{document.updated}</span>
            {document.owner && <span>Owned by {document.owner}</span>}
          </div>
        </div>
        <a
          className="source-link"
          href={'/sources/' + document.path}
          target="_blank"
          rel="noreferrer"
        >
          Read Markdown <ArrowUpRight size={16} />
        </a>
      </div>
      {document.kind === 'guide' || document.kind === 'epic' ? (
        <article className="document">
          <Markdown content={document.content} sourcePath={document.path} />
        </article>
      ) : (
        <Tabs defaultValue="spec" className="design-tabs">
          <TabsList aria-label="Feature documents">
            <TabsTrigger value="spec">Specification</TabsTrigger>
            <TabsTrigger value="hld">High-level design</TabsTrigger>
            <TabsTrigger value="lld">Low-level design</TabsTrigger>
            <TabsTrigger value="data">Data modelling</TabsTrigger>
          </TabsList>
          <TabsContent value="spec">
            <article className="document">
              <Markdown content={document.content} sourcePath={document.path} />
            </article>
          </TabsContent>
          {(['hld', 'lld', 'data'] as const).map((part) => (
            <TabsContent key={part} value={part}>
              <article className="document">
                {document.designs[part] ? (
                  <Markdown
                    content={document.designs[part]}
                    sourcePath={document.path}
                  />
                ) : (
                  <p>
                    {part === 'data'
                      ? 'No data modelling documented. This section is optional when the feature has no data-model impact.'
                      : 'Not yet documented. Record the agreed design in the canonical spec.'}
                  </p>
                )}
              </article>
            </TabsContent>
          ))}
        </Tabs>
      )}
      {document.kind === 'spec' && <FeatureTickets document={document} />}
      <footer className="document-footer">
        <FileText size={16} />
        <code>{document.path}</code>
        <span>
          Read-only view · edit with{' '}
          {document.owner
            ? `$decoup-${SKILL_PREFIX[String(document.owner)] ?? '?'}-to-spec in ${String(document.owner)}`
            : 'the owning repo’s to-spec skill'}
        </span>
      </footer>
    </>
  );
}

function FeatureTickets({ document }: { document: Document }) {
  const mine = tickets.filter((ticket) => ticket.feature === document.id);
  return (
    <section className="document">
      <h2>Tickets</h2>
      {mine.length ? (
        <ul>
          {mine.map((ticket) => (
            <li key={ticket.repo + ticket.id}>
              <strong>{ticket.externalKey ?? ticket.id}</strong> {ticket.title} ·{' '}
              <span className="badge">{ticket.state}</span>{' '}
              {ticket.criteria.join(', ')}
              {ticket.featureRevision !== null &&
                ticket.featureRevision < document.revision && (
                  <em>
                    {' '}
                    · cut from revision {ticket.featureRevision}; re-check
                    against revision {document.revision}
                  </em>
                )}
              <span className="skill-path"> · {ticket.repo}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p>
          No tickets yet. Once this revision is approved, the owning repo’s
          to-ticket skill writes them to <code>.ai/knowledge/work/</code>.
        </p>
      )}
    </section>
  );
}

function Flow({
  title,
  steps,
  repository,
}: {
  title: string;
  steps: string[][];
  repository: Repository;
}) {
  return (
    <figure className="flow">
      <figcaption>{title}</figcaption>
      <ol className="flow-steps">
        {steps.map((stage, index) => (
          <li key={index}>
            <div className="flow-node">
              {stage.map((name) => (
                <SkillLink key={name} name={name} repository={repository} />
              ))}
            </div>
            {index < steps.length - 1 && (
              <span className="flow-arrow" aria-hidden="true">
                →
              </span>
            )}
          </li>
        ))}
      </ol>
    </figure>
  );
}

function SkillLink({
  name,
  repository,
}: {
  name: string;
  repository: Repository;
}) {
  const skill = repository.skills.find(
    (entry) => entry.name === name || name.startsWith(entry.name + ' '),
  );
  return skill ? (
    <a href={'#' + repository.name + '-' + skill.name}>{name}</a>
  ) : (
    <span>{name}</span>
  );
}

function Skills({
  repository,
  onOpenGuide,
}: {
  repository: Repository;
  onOpenGuide: () => void;
}) {
  const [query, setQuery] = useState('');
  // resolved per repo by the AI Skill OS: only installed skills, project overlay included
  const skillMap: SkillMap = repository.skillMap ?? {
    stages: [],
    situations: [],
    flows: [],
    next: {},
  };
  const has = (name: string) =>
    repository.skills.some((skill) => skill.name === name);
  const stageOf = (name: string) =>
    skillMap.stages.find((stage) => stage.skills.includes(name));
  const nextOf = (name: string) => (skillMap.next[name] ?? []).filter(has);
  const situations = skillMap.situations;
  const flows = skillMap.flows;
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = repository.skills.filter((skill) => {
    const text = (
      skill.name +
      ' ' +
      skill.description +
      ' ' +
      (stageOf(skill.name)?.title ?? '')
    ).toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  return (
    <>
      <div className="document-heading">
        <div>
          <p className="eyebrow">INSTALLED IN THIS REPOSITORY</p>
          <h1>{repository.name}</h1>
          <p className="summary">
            {repository.skills.length} skills · read from the checkout when the
            catalog refreshes.
          </p>
        </div>
      </div>
      <section className="invocation-note">
        <strong>Two kinds of skills.</strong> <em>AI Skill OS</em> skills are
        pinned in <code>.ai/lock.yaml</code> and change only through{' '}
        <code>ai-skills update</code>; <em>project</em> skills are edited in
        this repo. Manual skills need your explicit <code>$name</code>; the
        others are picked for matching work. None runs in the background or
        grants permission to commit, publish or change requirements. Not sure
        which one? In the repo, run{' '}
        <code>{'ai-skills which "what you want to do"'}</code>, or{' '}
        <code>ai-skills next</code> for what the project state suggests.
      </section>
      {!repository.available ? (
        <section className="document">
          <h2>Checkout unavailable</h2>
          <p>
            Restore the sibling repository and refresh the catalog to see its
            installed skills.
          </p>
        </section>
      ) : !repository.skills.length ? (
        <section className="document">
          <h2>No repo-local skills installed</h2>
          <p>
            This repository provides the spec source and reader. Use the BE, FE
            or mobile planning skill from its owning repository. Global and
            plugin skills are not included in this inventory.
          </p>
        </section>
      ) : (
        <>
          <section className="flow-panel">
            <h2>What do I need right now?</h2>
            <p>Find your situation; the skill to start with is on the right.</p>
            <dl className="situations">
              {situations.map((situation) => (
                <div key={situation.need} className="situation">
                  <dt>{situation.need}</dt>
                  <dd>
                    <span className="situation-skills">
                      {situation.skills.map((name) => (
                        <SkillLink
                          key={name}
                          name={name}
                          repository={repository}
                        />
                      ))}
                    </span>
                    <span className="situation-then">then {situation.after}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="flow-panel">
            <h2>Stages</h2>
            <p>Every installed skill, by where it fits in the work.</p>
            <div className="stages">
              {skillMap.stages.map((stage) => (
                  <div key={stage.id} className="stage">
                    <h3>{stage.title}</h3>
                    <p>{stage.summary}</p>
                    <div className="flow-node">
                      {stage.skills.map((name) => (
                        <SkillLink
                          key={name}
                          name={name}
                          repository={repository}
                        />
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </section>
          <section className="flow-panel">
            <h2>Skill flows</h2>
            <p>
              Suggested handoffs, not automatic chains. Click a skill to find
              its instructions below.
            </p>
            {(repository.short === 'fe' || repository.short === 'mb') && (
              <p>
                <button
                  type="button"
                  className="underline"
                  onClick={onOpenGuide}
                >
                  Shared brand, native mobile UI: usage prompts and approval
                  flow
                </button>
              </p>
            )}
            {flows.map((flow) => (
              <div key={flow.title}>
                <Flow
                  title={flow.title}
                  repository={repository}
                  steps={flow.steps}
                />
                {flow.note && <p className="flow-note">{flow.note}</p>}
              </div>
            ))}
          </section>
          <section className="flow-panel">
            <h2>All skills</h2>
            <input
              className="skill-search"
              type="search"
              placeholder="Filter by name, description or stage (e.g. bug, spec, design)"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Filter skills"
            />
            <p>
              {shown.length} of {repository.skills.length} skills
            </p>
          </section>
          <div className="skills-list">
            {shown.map((skill) => {
              const stage = stageOf(skill.name);
              const next = nextOf(skill.name);
              const managed = skill.origin.startsWith('AI Skill OS');
              return (
                <article
                  className="skill-card"
                  key={skill.name}
                  id={repository.name + '-' + skill.name}
                >
                  <div className="skill-card-heading">
                    <h2>{skill.name}</h2>
                    <span className="badge">{skill.invocation}</span>
                  </div>
                  <p>{skill.description}</p>
                  {next.length > 0 && (
                    <p className="skill-next">
                      <strong>Usually next:</strong>{' '}
                      {next.map((name, index) => (
                        <span key={name}>
                          {index > 0 && ', '}
                          <SkillLink name={name} repository={repository} />
                        </span>
                      ))}
                    </p>
                  )}
                  <div className="metadata">
                    {stage && <span className="badge">{stage.title}</span>}
                    <span
                      className={
                        'badge ' +
                        (skill.origin === 'Project-owned' ? 'owned' : '')
                      }
                    >
                      {skill.origin}
                    </span>
                    <code>${skill.name}</code>
                  </div>
                  <p className="skill-path">
                    <strong>Read / edit:</strong> <code>{skill.editPath}</code>
                  </p>
                  <a
                    className="source-link"
                    href={'/sources/' + skill.path}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Read SKILL.md <ArrowUpRight size={16} />
                  </a>
                  {managed ? (
                    <p className="source-note">
                      Managed by the AI Skill OS: change it there and run{' '}
                      <code>ai-skills update</code>, or{' '}
                      <code>ai-skills fork</code> it into a project skill.
                    </p>
                  ) : (
                    skill.origin !== 'Project-owned' &&
                    skill.origin !== 'Unregistered' && (
                      <p className="source-note">
                        Vendored third-party original: keep it untouched;
                        customize an independently named project-owned copy.
                      </p>
                    )
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

export default function Library() {
  const [location, setLocation] = useState({
    tab: 'delivery',
    doc: '',
    repo: 'decoup-be',
  });
  useEffect(() => {
    const update = () => {
      const query = new URLSearchParams(window.location.search);
      const repositoryAliases: Record<string, string> = {
        'decoup-frontend': 'decoup-web',
        'decoup-backend': 'decoup-be',
        'decoup-mobile': 'decoup-mb',
      };
      const requestedRepository = query.get('repo') || 'decoup-be';
      setLocation({
        tab: query.get('tab') === 'skills' ? 'skills' : 'delivery',
        doc: query.get('doc') || '',
        repo: repositoryAliases[requestedRepository] || requestedRepository,
      });
    };
    update();
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  function navigate(change: Partial<typeof location>) {
    const next = { ...location, ...change };
    window.history.pushState(null, '', '?' + new URLSearchParams(next));
    setLocation(next);
    window.scrollTo({ top: 0 });
  }
  const selected = documents.find((document) => document.id === location.doc);
  const repository = repositories.find(
    (candidate) => candidate.name === location.repo,
  );
  return (
    <Tabs
      value={location.tab}
      onValueChange={(tab) => navigate({ tab: String(tab) })}
    >
      <SidebarProvider className="library">
        <Sidebar>
          <SidebarHeader className="brand">
            <div className="brand-mark">D</div>
            <div>
              <strong>DecoUp</strong>
              <span>Delivery & skills</span>
            </div>
          </SidebarHeader>
          <SidebarContent>
            {location.tab === 'skills' ? (
              <SidebarGroup>
                <SidebarGroupLabel>Repositories</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {repositories.map((entry) => (
                      <SidebarMenuItem key={entry.name}>
                        <SidebarMenuButton
                          className="document-link"
                          isActive={location.repo === entry.name}
                          onClick={() => navigate({ repo: entry.name })}
                        >
                          <BookOpen />
                          <span>
                            {entry.name} ·{' '}
                            {entry.available
                              ? entry.skills.length
                              : 'unavailable'}
                          </span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ) : (
              <>
                <SidebarGroup>
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        className="document-link"
                        isActive={!location.doc}
                        onClick={() => navigate({ doc: '' })}
                      >
                        <FileText />
                        {epics.length} Epics · {currentSpecifications.length}{' '}
                        current Features
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroup>
                {groups.map((group) => {
                  const entries = documents.filter((document) =>
                    group.key === 'guide'
                      ? document.kind === 'guide'
                      : group.key === 'epic'
                        ? document.kind === 'epic'
                        : document.kind === 'spec' &&
                          document.scope === group.key,
                  );
                  return (
                    <SidebarGroup key={group.key}>
                      <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                      <SidebarGroupContent>
                        <SidebarMenu>
                          {entries.map((document) => (
                            <SidebarMenuItem key={document.id}>
                              <SidebarMenuButton
                                isActive={location.doc === document.id}
                                onClick={() => navigate({ doc: document.id })}
                                className="document-link"
                              >
                                {document.kind === 'guide' ? (
                                  <BookOpen />
                                ) : (
                                  <FileText />
                                )}
                                <span>{document.title}</span>
                              </SidebarMenuButton>
                            </SidebarMenuItem>
                          ))}
                          {!entries.length && (
                            <li className="empty-group">
                              No specifications yet
                            </li>
                          )}
                        </SidebarMenu>
                      </SidebarGroupContent>
                    </SidebarGroup>
                  );
                })}
              </>
            )}
          </SidebarContent>
          <SidebarFooter className="sidebar-note">
            <span className="local-dot" />
            Local workspace · read-only
          </SidebarFooter>
        </Sidebar>
        <SidebarInset className="reading-pane">
          <header className="topbar">
            <div>
              <SidebarTrigger />
              <TabsList aria-label="Workspace sections" variant="line">
                <TabsTrigger value="delivery">Delivery</TabsTrigger>
                <TabsTrigger value="skills">Skills</TabsTrigger>
              </TabsList>
            </div>
            <span className="badge">Markdown source</span>
          </header>
          <main id="main-content">
            <TabsContent value="delivery">
              {location.doc ? (
                selected ? (
                  <DocumentReader key={selected.id} document={selected} />
                ) : (
                  <section className="document">
                    <h1>Document not found</h1>
                    <p>Choose an existing feature or guide from the sidebar.</p>
                  </section>
                )
              ) : (
                <>
                  <div className="document-heading">
                    <div>
                      <p className="eyebrow">
                        EPICS AND FEATURE SPECIFICATIONS
                      </p>
                      <h1>Delivery</h1>
                      <p className="summary">
                        Business outcomes grouped into bounded Features with
                        stable Stories, acceptance criteria and designs.
                      </p>
                    </div>
                  </div>
                  {!epics.length ? (
                    <section className="document">
                      <h2>No delivery Epics yet</h2>
                      <p>
                        Create an Epic and its first agreed Feature with your
                        repository’s to-spec skill.
                      </p>
                      <p>
                        Each feature will appear here with its scope, approval
                        status and design sections. Shared behavior and
                        owner-specific specs remain linked through their
                        existing spec IDs.
                      </p>
                    </section>
                  ) : (
                    <div className="feature-list">
                      {epics.map((epic) => (
                        <article className="feature-card" key={epic.id}>
                          <div className="metadata">
                            <span>Epic</span>
                            <span className="badge">{epic.status}</span>
                          </div>
                          <h2>
                            <a
                              href={
                                '?tab=delivery&doc=' +
                                encodeURIComponent(epic.id)
                              }
                            >
                              {epic.title}
                            </a>
                          </h2>
                          <p>{epic.summary}</p>
                          <p className="eyebrow">FEATURES</p>
                          <ul>
                            {epic.features.map((featureId) => {
                              const feature = specifications.find(
                                (document) => document.id === featureId,
                              );
                              return feature ? (
                                <li key={feature.id}>
                                  <a
                                    href={
                                      '?tab=delivery&doc=' +
                                      encodeURIComponent(feature.id)
                                    }
                                  >
                                    {feature.title}
                                  </a>{' '}
                                  · {feature.stories.length} Stories ·{' '}
                                  {feature.status}
                                </li>
                              ) : null;
                            })}
                          </ul>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}
            </TabsContent>
            <TabsContent value="skills">
              {repository ? (
                <Skills
                  repository={repository}
                  onOpenGuide={() =>
                    navigate({ tab: 'delivery', doc: 'GUIDE-BRAND-NATIVE-UI' })
                  }
                />
              ) : (
                <section className="document">
                  <h1>Repository not found</h1>
                  <p>Choose an available repository from the sidebar.</p>
                </section>
              )}
            </TabsContent>
          </main>
        </SidebarInset>
      </SidebarProvider>
    </Tabs>
  );
}
