"use client";

import {
  ArrowLeft,
  CalendarDays,
  ClipboardPen,
  ExternalLink,
  Info,
  MapPin,
  MonitorPlay,
  Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { FC, ReactNode } from "react";

import { BlocksText } from "@/components/BlocksText";
import { DateRangeText } from "@/components/DateRangeText";
import { ProseContent } from "@/components/ProseContent";
import { ShareButton } from "@/components/Share/ShareButton";
import { getStrapiMedia } from "@/lib/strapi";
import {
  getBlocksText,
  getTextExcerpt,
  isRedundantSummary,
} from "@/lib/text/text.utils";
import { useGetEvents } from "@/openapi/event/event";
import type { Event, GetEventsParams } from "@/openapi/model";

import { PageBackgroundImg } from "../PageBackgroundImg";
import { PageContent } from "../PageContent";
import { AddToCalendarButton } from "./AddToCalendarButton";
import { canAddToCalendar } from "./eventCalendar";
import {
  EventDateBadge,
  EventTags,
  getEventStatus,
  isOnlineEvent,
} from "./EventMeta";
import type { EventStatus } from "./EventMeta";

interface Props {
  /** The params prefetched by the server component (same query key) */
  params: GetEventsParams;
  /** Reference date (iso) for the event status, set by the server */
  now: string;
}

const InfoItem: FC<{ icon: ReactNode; label: string; children: ReactNode }> = (
  props
) => {
  const { icon, label, children } = props;
  return (
    <div className="flex gap-3">
      <div className="text-title-color-500 mt-0.5 flex-none">{icon}</div>
      <div>
        <dt className="text-xs font-medium tracking-wide text-neutral-500 uppercase">
          {label}
        </dt>
        <dd className="text-neutral-800">{children}</dd>
      </div>
    </div>
  );
};

const iconClassName = "size-5";

/** The strapi link may omit the protocol (www.example.com) */
const getExternalUrl = (link: string) =>
  /^https?:\/\//u.test(link) ? link : `https://${link.replace(/^\/\//u, "")}`;

/** Dates, place, organizers, programmes and actions */
const EventInfoPanel: FC<{ event: Event; status: EventStatus }> = (props) => {
  const { event, status } = props;
  const online = isOnlineEvent(event);
  const programmes = (event.programmes ?? []).filter((p) => p.slug);
  return (
    <div className="bg-brand-color-50 ring-brand-color-200 flex flex-col gap-6 rounded-2xl p-4 ring-1 sm:p-6">
      <h2 className="text-title-color-800 text-lg font-medium">
        Infos pratiques
      </h2>
      <dl className="flex flex-col gap-4 text-sm">
        <InfoItem
          label="Dates"
          icon={<CalendarDays aria-hidden="true" className={iconClassName} />}
        >
          <DateRangeText period={event} className="first-letter:capitalize" />
        </InfoItem>
        {online ? (
          <InfoItem
            label="Lieu"
            icon={<MonitorPlay aria-hidden="true" className={iconClassName} />}
          >
            En ligne
          </InfoItem>
        ) : (
          event.location && (
            <InfoItem
              label="Lieu"
              icon={<MapPin aria-hidden="true" className={iconClassName} />}
            >
              {event.location}
            </InfoItem>
          )
        )}
        {event.organizers && (
          <InfoItem
            label="Animé par"
            icon={<Users aria-hidden="true" className={iconClassName} />}
          >
            {event.organizers}
          </InfoItem>
        )}
      </dl>

      {programmes.length > 0 && (
        <div className="border-brand-color-200 flex flex-col gap-2 border-t pt-5 text-sm">
          <p className="text-xs font-medium tracking-wide text-neutral-500 uppercase">
            {programmes.length === 1
              ? "Fait partie du programme"
              : "Fait partie des programmes"}
          </p>
          <ul className="flex flex-col gap-1.5">
            {programmes.map((programme) => (
              <li key={programme.documentId}>
                <Link
                  href={`/programme/${encodeURIComponent(programme.slug ?? "")}`}
                  className="text-title-color-700 hover:text-title-color-900 font-medium underline decoration-current/30 underline-offset-4 outline-green-500 hover:decoration-current"
                >
                  {programme.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <Link
          href="/contact"
          className="bg-title-color-600 hover:bg-title-color-700 rounded-full px-4 py-2.5 text-center text-sm font-medium text-white outline-green-500 transition-colors"
        >
          {status === "past"
            ? "Être informé·e des prochaines dates"
            : "Me contacter pour participer"}
        </Link>
        {status !== "past" && canAddToCalendar(event) && (
          <AddToCalendarButton event={event} />
        )}
        {event.facebookLink && (
          <a
            href={event.facebookLink}
            target="_blank"
            rel="noreferrer"
            className="border-brand-color-400 text-title-color-800 hover:bg-brand-color-100 flex items-center justify-center gap-2 rounded-full border bg-white px-4 py-2.5 text-sm font-medium outline-green-500 transition-colors"
          >
            <ExternalLink aria-hidden="true" className="size-4" />
            Voir sur Facebook
          </a>
        )}
        <ShareButton
          title={event.displayTitle ?? event.title}
          text={
            event.summary || getTextExcerpt(getBlocksText(event.description))
          }
          className="py-1.5 text-xs md:py-2.5 md:text-sm [&_svg]:size-3.5 md:[&_svg]:size-4"
        />
      </div>
    </div>
  );
};

/** The registration form and the external page, opened in a new tab */
const EventLinksCard: FC<{
  registrationUrl: string | null;
  link: string | null;
}> = (props) => {
  const { registrationUrl, link } = props;
  return (
    <section className="ring-brand-color-200 flex flex-col gap-4 rounded-2xl bg-white p-4 ring-1 sm:p-6">
      <h2 className="text-title-color-800 flex items-start gap-2 text-lg leading-snug font-medium">
        {/* On the first line when the title wraps */}
        {registrationUrl === null ? (
          <Info
            aria-hidden="true"
            className="text-title-color-500 mt-0.5 size-5 flex-none"
          />
        ) : (
          <ClipboardPen
            aria-hidden="true"
            className="text-title-color-500 mt-0.5 size-5 flex-none"
          />
        )}
        {registrationUrl === null ? "Plus d’informations" : "Inscription"}
      </h2>
      {registrationUrl !== null && (
        <p className="text-sm text-neutral-700">
          L&rsquo;inscription se fait en ligne, via le formulaire.
        </p>
      )}
      <div className="flex flex-col gap-2">
        {registrationUrl !== null && (
          <a
            href={getExternalUrl(registrationUrl)}
            target="_blank"
            rel="noreferrer"
            className="bg-title-color-600 hover:bg-title-color-700 flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-white outline-green-500 transition-colors"
          >
            <ExternalLink aria-hidden="true" className="size-4" />
            S&rsquo;inscrire
          </a>
        )}
        {link !== null && (
          <a
            href={getExternalUrl(link)}
            target="_blank"
            rel="noreferrer"
            className="border-brand-color-400 text-title-color-800 hover:bg-brand-color-100 flex items-center justify-center gap-2 rounded-full border bg-white px-4 py-2.5 text-sm font-medium outline-green-500 transition-colors"
          >
            <ExternalLink aria-hidden="true" className="size-4" />
            En savoir plus
          </a>
        )}
      </div>
    </section>
  );
};

export const EventDetail: FC<Props> = (props) => {
  const { params, now } = props;
  const { data, error, isPending } = useGetEvents(params);

  if (isPending) {
    return null;
  }
  if (error) {
    return (
      <p className="text-red-700">Impossible de charger l&rsquo;événement.</p>
    );
  }
  const event = data.data?.[0];
  if (!event) {
    return <p>NotFound</p>;
  }

  const shareText =
    event.summary || getTextExcerpt(getBlocksText(event.description));
  const cover = getStrapiMedia(event.cover);
  const status = getEventStatus(event, now);
  const summary =
    event.summary &&
    !isRedundantSummary(event.summary, {
      title: event.displayTitle ?? event.title,
      description: getBlocksText(event.description),
    })
      ? event.summary
      : null;

  // No registration once the event is over
  const registrationUrl =
    event.registrationFormUrl && status !== "past"
      ? event.registrationFormUrl
      : null;
  const link = event.link || null;

  return (
    <div>
      <PageBackgroundImg url={cover ?? ""} />
      <PageContent>
        {/* Sharing at hand, before the details (also in the info panel) */}
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/agenda"
            className="text-title-color-600 hover:text-title-color-800 flex w-fit items-center gap-1.5 text-sm font-medium outline-green-500 transition-colors"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Retour à l&rsquo;agenda
          </Link>
          <ShareButton
            title={event.displayTitle ?? event.title}
            text={shareText}
            className="px-3 py-1.5 text-xs md:px-4 md:py-2 md:text-sm [&_svg]:size-3.5 md:[&_svg]:size-4"
          />
        </div>

        <header className="mt-6 flex flex-col gap-3">
          <EventTags eventType={event.eventType} status={status} />
          <h1 className="heading-page">{event.displayTitle ?? event.title}</h1>
          {summary !== null && (
            <p className="max-w-3xl text-lg leading-8 text-neutral-700">
              {summary}
            </p>
          )}
        </header>

        {cover !== null && (
          <div className="bg-brand-color-200 relative mt-8 aspect-16/9 overflow-hidden rounded-2xl md:aspect-21/9">
            <Image
              alt=""
              fill={true}
              priority={true}
              sizes="(min-width: 1280px) 1100px, 100vw"
              className="object-cover"
              src={cover}
            />
            <EventDateBadge period={event} className="absolute top-4 left-4" />
          </div>
        )}

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
          {/* First on small screens, next to the description on large ones */}
          <aside className="flex flex-col gap-6 lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1 lg:self-start">
            <EventInfoPanel event={event} status={status} />
            {(registrationUrl !== null || link !== null) && (
              <EventLinksCard registrationUrl={registrationUrl} link={link} />
            )}
          </aside>

          <ProseContent className="lg:col-start-1 lg:row-start-1">
            <BlocksText content={event.description} />
          </ProseContent>
        </div>
      </PageContent>
    </div>
  );
};
