'use client';

import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import type {
  ApplicantProfile,
  AuthUser,
  DepartmentLookup,
  RankLookup,
  SeaServiceItem,
  VesselTypeLookup,
} from '@maritime/contracts';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CheckboxField,
  SegmentedTabs,
  SelectField,
  TextAreaField,
  TextField,
} from '@maritime/ui';
import { PROFILE_COPY } from '../../copy/profile';
import {
  createBrowserApiClient,
  ensureCsrfCookie,
  formatApiErrorMessage,
} from '../../lib/auth-client';
import {
  paiseToRupeesInput,
  parseLanguagesInput,
  rupeesInputToPaise,
} from '../../lib/profile-helpers';
import { ApplicantHeader } from './applicant-header';
import { ApplicantSidebar } from './applicant-sidebar';

type ModeOption = 'SEAFARER' | 'STUDENT';

export function ApplicantProfileWorkspace() {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [departments, setDepartments] = useState<DepartmentLookup[]>([]);
  const [ranks, setRanks] = useState<RankLookup[]>([]);
  const [vesselTypes, setVesselTypes] = useState<VesselTypeLookup[]>([]);
  const [savedProfile, setSavedProfile] = useState<ApplicantProfile | null>(null);

  // Profile form state
  const [mode, setMode] = useState<ModeOption>('SEAFARER');
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [nationality, setNationality] = useState('Indian');
  const [languagesInput, setLanguagesInput] = useState('English');
  const [city, setCity] = useState('');
  const [stateOrRegion, setStateOrRegion] = useState('');
  const [country, setCountry] = useState('India');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [headline, setHeadline] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [rankId, setRankId] = useState('');
  const [selectedVesselTypeIds, setSelectedVesselTypeIds] = useState<string[]>([]);
  const [availabilityDate, setAvailabilityDate] = useState('');
  const [salaryRupees, setSalaryRupees] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState('');
  const [instituteName, setInstituteName] = useState('');
  const [courseName, setCourseName] = useState('');
  const [expectedGraduationDate, setExpectedGraduationDate] = useState('');

  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  // Sea Service state
  const [seaServices, setSeaServices] = useState<SeaServiceItem[]>([]);
  const [editingSeaId, setEditingSeaId] = useState<string | null>(null);
  const [vesselName, setVesselName] = useState('');
  const [seaVesselTypeId, setSeaVesselTypeId] = useState('');
  const [seaRankId, setSeaRankId] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [seaSaving, setSeaSaving] = useState(false);
  const [seaError, setSeaError] = useState<string | null>(null);
  const [seaSuccess, setSeaSuccess] = useState<string | null>(null);

  const hydrateFromProfile = useCallback(
    (
      profile: ApplicantProfile | null,
      fallbackContact: { email: string | null; phone: string | null },
    ) => {
      setSavedProfile(profile);
      if (!profile) {
        setContactEmail(fallbackContact.email ?? '');
        setContactPhone(fallbackContact.phone ?? '');
        setSeaServices([]);
        return;
      }

      setMode(profile.isStudent ? 'STUDENT' : 'SEAFARER');
      setFullName(profile.fullName);
      setDateOfBirth(profile.dateOfBirth ?? '');
      setNationality(profile.nationality);
      setLanguagesInput(profile.languages.join(', '));
      setCity(profile.city ?? '');
      setStateOrRegion(profile.stateOrRegion ?? '');
      setCountry(profile.country ?? '');
      setContactEmail(profile.contactEmail ?? fallbackContact.email ?? '');
      setContactPhone(profile.contactPhone ?? fallbackContact.phone ?? '');
      setHeadline(profile.headline ?? '');
      setDepartmentId(profile.departmentId ?? '');
      setRankId(profile.rankId ?? '');
      setSelectedVesselTypeIds(profile.vesselTypes.map((vt) => vt.id));
      setAvailabilityDate(profile.availabilityDate ?? '');
      setSalaryRupees(paiseToRupeesInput(profile.expectedSalaryPaise));
      setYearsOfExperience(
        profile.yearsOfExperience !== null && profile.yearsOfExperience !== undefined
          ? String(profile.yearsOfExperience)
          : '',
      );
      setInstituteName(profile.instituteName ?? '');
      setCourseName(profile.courseName ?? '');
      setExpectedGraduationDate(profile.expectedGraduationDate ?? '');
      setSeaServices(profile.seaServices);
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const client = createBrowserApiClient();
        const me = await client.getMe();
        if (cancelled) return;
        setUser(me.data.user);

        const options = await client.getProfileOptions();
        if (cancelled) return;
        setDepartments(options.data.departments);
        setRanks(options.data.ranks);
        setVesselTypes(options.data.vesselTypes);

        if (me.data.user.role === 'APPLICANT') {
          const prof = await client.getMyProfile();
          if (cancelled) return;
          hydrateFromProfile(prof.data.profile, prof.data.accountContact);
        }
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [hydrateFromProfile]);

  const filteredRanks = useMemo(() => {
    if (!departmentId) return ranks;
    return ranks.filter((r) => r.departmentId === departmentId);
  }, [ranks, departmentId]);

  function handleDepartmentChange(nextDeptId: string): void {
    setDepartmentId(nextDeptId);
    if (rankId && !ranks.some((r) => r.id === rankId && r.departmentId === nextDeptId)) {
      setRankId('');
    }
  }

  function toggleVesselType(id: string, checked: boolean): void {
    setSelectedVesselTypeIds((prev) =>
      checked ? [...new Set([...prev, id])] : prev.filter((item) => item !== id),
    );
  }

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);
    setProfileSaving(true);

    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      const isStudent = mode === 'STUDENT';
      const parsedExperience = yearsOfExperience.trim()
        ? Number.parseInt(yearsOfExperience.trim(), 10)
        : undefined;

      const res = await client.upsertMyProfile({
        isStudent,
        fullName: fullName.trim(),
        ...(dateOfBirth ? { dateOfBirth } : {}),
        nationality: nationality.trim(),
        languages: parseLanguagesInput(languagesInput),
        ...(city.trim() ? { city: city.trim() } : {}),
        ...(stateOrRegion.trim() ? { stateOrRegion: stateOrRegion.trim() } : {}),
        ...(country.trim() ? { country: country.trim() } : {}),
        ...(contactEmail.trim() ? { contactEmail: contactEmail.trim() } : {}),
        ...(contactPhone.trim() ? { contactPhone: contactPhone.trim() } : {}),
        ...(headline.trim() ? { headline: headline.trim() } : {}),
        ...(!isStudent && departmentId ? { departmentId } : {}),
        ...(!isStudent && rankId ? { rankId } : {}),
        vesselTypeIds: selectedVesselTypeIds,
        ...(availabilityDate ? { availabilityDate } : {}),
        ...(salaryRupees.trim() ? { expectedSalaryPaise: rupeesInputToPaise(salaryRupees) } : {}),
        ...(parsedExperience !== undefined && Number.isFinite(parsedExperience)
          ? { yearsOfExperience: parsedExperience }
          : {}),
        ...(isStudent ? { instituteName: instituteName.trim() } : {}),
        ...(isStudent ? { courseName: courseName.trim() } : {}),
        ...(isStudent && expectedGraduationDate ? { expectedGraduationDate } : {}),
      });

      hydrateFromProfile(res.data.profile, res.data.accountContact);
      setProfileSuccess(PROFILE_COPY.profileForm.savedSuccess);
    } catch (error) {
      setProfileError(formatApiErrorMessage(error));
    } finally {
      setProfileSaving(false);
    }
  }

  function resetSeaServiceForm(): void {
    setEditingSeaId(null);
    setVesselName('');
    setSeaVesselTypeId('');
    setSeaRankId('');
    setCompanyName('');
    setFromDate('');
    setToDate('');
  }

  function startEditSeaService(item: SeaServiceItem): void {
    setSeaError(null);
    setSeaSuccess(null);
    setEditingSeaId(item.id);
    setVesselName(item.vesselName);
    setSeaVesselTypeId(item.vesselTypeId);
    setSeaRankId(item.rankId);
    setCompanyName(item.companyName);
    setFromDate(item.fromDate);
    setToDate(item.toDate ?? '');
  }

  async function handleSeaServiceSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSeaError(null);
    setSeaSuccess(null);
    setSeaSaving(true);

    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      if (editingSeaId) {
        await client.updateMySeaService(editingSeaId, {
          vesselName: vesselName.trim(),
          vesselTypeId: seaVesselTypeId,
          rankId: seaRankId,
          companyName: companyName.trim(),
          fromDate,
          toDate: toDate ? toDate : null,
        });
      } else {
        await client.createMySeaService({
          vesselName: vesselName.trim(),
          vesselTypeId: seaVesselTypeId,
          rankId: seaRankId,
          companyName: companyName.trim(),
          fromDate,
          ...(toDate ? { toDate } : {}),
        });
      }
      const list = await client.listMySeaServices();
      setSeaServices(list.data);
      resetSeaServiceForm();
      setSeaSuccess(PROFILE_COPY.seaService.savedMessage);
    } catch (error) {
      setSeaError(formatApiErrorMessage(error));
    } finally {
      setSeaSaving(false);
    }
  }

  async function handleDeleteSeaService(seaServiceId: string): Promise<void> {
    setSeaError(null);
    setSeaSuccess(null);
    try {
      await ensureCsrfCookie();
      const client = createBrowserApiClient();
      await client.deleteMySeaService(seaServiceId);
      const list = await client.listMySeaServices();
      setSeaServices(list.data);
      if (editingSeaId === seaServiceId) {
        resetSeaServiceForm();
      }
      setSeaSuccess(PROFILE_COPY.seaService.deletedMessage);
    } catch (error) {
      setSeaError(formatApiErrorMessage(error));
    }
  }

  if (isLoading) {
    return (
      <div className="maritime-page-bg min-h-screen">
        <ApplicantHeader activePath="/profile" />
        <main className="portal-main relative mx-auto max-w-4xl px-6 py-10 text-sm text-[#64748B]">
          Loading...
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="maritime-page-bg min-h-screen">
        <ApplicantHeader activePath="/profile" />
        <main className="portal-main relative mx-auto max-w-xl px-6 py-10">
          <Card title={PROFILE_COPY.authRequired.title}>
            <div className="space-y-4">
              <p className="text-sm text-[#475569]">{PROFILE_COPY.authRequired.message}</p>
              <Link
                href="/login"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0B2545] px-4 text-sm font-semibold text-white"
              >
                {PROFILE_COPY.authRequired.signInCta}
              </Link>
            </div>
          </Card>
        </main>
      </div>
    );
  }

  if (user.role !== 'APPLICANT') {
    return (
      <div className="maritime-page-bg min-h-screen">
        <ApplicantHeader activePath="/profile" />
        <main className="portal-main relative mx-auto max-w-xl px-6 py-10">
          <Card title={PROFILE_COPY.roleRestricted.title}>
            <div className="space-y-4">
              <p className="text-sm text-[#475569]">{PROFILE_COPY.roleRestricted.message}</p>
              <Link
                href="/login"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0B2545] px-4 text-sm font-semibold text-white"
              >
                {PROFILE_COPY.roleRestricted.backToAccount}
              </Link>
            </div>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="maritime-page-bg min-h-screen">
      <ApplicantHeader activePath="/profile" />

      <main className="portal-main relative mx-auto max-w-6xl px-6 py-8">
        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <ApplicantSidebar active="my-cv" />

          <div className="space-y-6">
            <div className="relative overflow-hidden rounded-2xl border border-[#133B6A]/20 bg-gradient-to-r from-[#0B2545] via-[#133B6A] to-[#1a4f8a] px-6 py-6 text-white shadow-lg">
              <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#E28E28]/20 blur-2xl" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-200/90">
                Seafarer workspace
              </p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">
                My Profile &amp; CV
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-200/90">
                Keep your profile complete so verified recruiters and matched vacancies can find
                you.
              </p>
            </div>

            <Card
              title={PROFILE_COPY.profileForm.cardTitle}
              subtitle={PROFILE_COPY.profileForm.cardSubtitle}
              actions={
                savedProfile ? (
                  <Link
                    href="/profile/summary"
                    className="inline-flex h-9 items-center rounded-lg border border-[#CBD5E1] bg-slate-50 px-3 text-xs font-semibold text-[#0B2545] hover:bg-slate-100"
                  >
                    {PROFILE_COPY.profileForm.viewSummaryCta}
                  </Link>
                ) : null
              }
            >
              <div className="mb-5 overflow-hidden rounded-xl border border-slate-200">
                <SegmentedTabs
                  ariaLabel="Profile mode"
                  options={[
                    { value: 'SEAFARER', label: PROFILE_COPY.profileForm.seafarerModeTab },
                    { value: 'STUDENT', label: PROFILE_COPY.profileForm.studentModeTab },
                  ]}
                  value={mode}
                  onChange={setMode}
                />
              </div>

              <AlertBanner tone="info" className="mb-5">
                {PROFILE_COPY.profileForm.visibilityNotice}
              </AlertBanner>

              <form
                onSubmit={(event) => {
                  void handleProfileSubmit(event);
                }}
                className="space-y-5"
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <TextField
                    name="fullName"
                    isRequired
                    label={PROFILE_COPY.profileForm.fullNameLabel}
                    placeholder={PROFILE_COPY.profileForm.fullNamePlaceholder}
                    value={fullName}
                    onChange={setFullName}
                  />
                  <TextField
                    name="nationality"
                    isRequired
                    label={PROFILE_COPY.profileForm.nationalityLabel}
                    placeholder={PROFILE_COPY.profileForm.nationalityPlaceholder}
                    value={nationality}
                    onChange={setNationality}
                  />
                  <TextField
                    name="dateOfBirth"
                    type="date"
                    label={PROFILE_COPY.profileForm.dobLabel}
                    value={dateOfBirth}
                    onChange={setDateOfBirth}
                  />
                  <TextField
                    name="languages"
                    isRequired
                    label={PROFILE_COPY.profileForm.languagesLabel}
                    placeholder={PROFILE_COPY.profileForm.languagesPlaceholder}
                    value={languagesInput}
                    onChange={setLanguagesInput}
                  />
                  <TextField
                    name="contactEmail"
                    type="email"
                    label={PROFILE_COPY.profileForm.contactEmailLabel}
                    value={contactEmail}
                    onChange={setContactEmail}
                  />
                  <TextField
                    name="contactPhone"
                    type="tel"
                    label={PROFILE_COPY.profileForm.contactPhoneLabel}
                    value={contactPhone}
                    onChange={setContactPhone}
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <TextField
                    name="city"
                    label={PROFILE_COPY.profileForm.cityLabel}
                    value={city}
                    onChange={setCity}
                  />
                  <TextField
                    name="stateOrRegion"
                    label={PROFILE_COPY.profileForm.stateLabel}
                    value={stateOrRegion}
                    onChange={setStateOrRegion}
                  />
                  <TextField
                    name="country"
                    label={PROFILE_COPY.profileForm.countryLabel}
                    value={country}
                    onChange={setCountry}
                  />
                </div>

                <TextAreaField
                  name="headline"
                  label={PROFILE_COPY.profileForm.headlineLabel}
                  placeholder={PROFILE_COPY.profileForm.headlinePlaceholder}
                  value={headline}
                  onChange={setHeadline}
                  rows={2}
                />

                {mode === 'STUDENT' ? (
                  <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2">
                    <TextField
                      name="instituteName"
                      isRequired
                      label={PROFILE_COPY.profileForm.instituteLabel}
                      placeholder={PROFILE_COPY.profileForm.institutePlaceholder}
                      value={instituteName}
                      onChange={setInstituteName}
                    />
                    <TextField
                      name="courseName"
                      isRequired
                      label={PROFILE_COPY.profileForm.courseLabel}
                      placeholder={PROFILE_COPY.profileForm.coursePlaceholder}
                      value={courseName}
                      onChange={setCourseName}
                    />
                    <TextField
                      name="expectedGraduationDate"
                      type="date"
                      isRequired
                      label={PROFILE_COPY.profileForm.graduationLabel}
                      value={expectedGraduationDate}
                      onChange={setExpectedGraduationDate}
                    />
                    <TextField
                      name="availabilityDate"
                      type="date"
                      label={PROFILE_COPY.profileForm.availabilityLabel}
                      value={availabilityDate}
                      onChange={setAvailabilityDate}
                    />
                  </div>
                ) : (
                  <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <SelectField
                        name="departmentId"
                        isRequired
                        label={PROFILE_COPY.profileForm.departmentLabel}
                        placeholder={PROFILE_COPY.profileForm.departmentPlaceholder}
                        value={departmentId}
                        onChange={handleDepartmentChange}
                        options={departments.map((d) => ({ value: d.id, label: d.name }))}
                      />
                      <SelectField
                        name="rankId"
                        isRequired
                        label={PROFILE_COPY.profileForm.rankLabel}
                        placeholder={PROFILE_COPY.profileForm.rankPlaceholder}
                        value={rankId}
                        onChange={setRankId}
                        options={filteredRanks.map((r) => ({ value: r.id, label: r.name }))}
                      />
                      <TextField
                        name="availabilityDate"
                        type="date"
                        label={PROFILE_COPY.profileForm.availabilityLabel}
                        value={availabilityDate}
                        onChange={setAvailabilityDate}
                      />
                      <TextField
                        name="salaryRupees"
                        type="number"
                        label={PROFILE_COPY.profileForm.salaryLabel}
                        description={PROFILE_COPY.profileForm.salaryHint}
                        value={salaryRupees}
                        onChange={setSalaryRupees}
                      />
                      <TextField
                        name="yearsOfExperience"
                        type="number"
                        label={PROFILE_COPY.profileForm.experienceLabel}
                        value={yearsOfExperience}
                        onChange={setYearsOfExperience}
                      />
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[#0F172A]">
                        {PROFILE_COPY.profileForm.vesselTypesLabel}
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {vesselTypes.map((vt) => (
                          <CheckboxField
                            key={vt.id}
                            isSelected={selectedVesselTypeIds.includes(vt.id)}
                            onChange={(checked) => toggleVesselType(vt.id, checked)}
                          >
                            {vt.name}
                          </CheckboxField>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {profileError ? <AlertBanner tone="error">{profileError}</AlertBanner> : null}
                {profileSuccess ? <AlertBanner tone="success">{profileSuccess}</AlertBanner> : null}

                <div className="flex justify-end">
                  <Button type="submit" isLoading={profileSaving}>
                    {profileSaving
                      ? PROFILE_COPY.profileForm.savingButton
                      : PROFILE_COPY.profileForm.saveButton}
                  </Button>
                </div>
              </form>
            </Card>

            <Card
              title={PROFILE_COPY.seaService.cardTitle}
              subtitle={PROFILE_COPY.seaService.cardSubtitle}
            >
              {!savedProfile ? (
                <AlertBanner tone="info">{PROFILE_COPY.seaService.requiresProfileNote}</AlertBanner>
              ) : (
                <div className="space-y-6">
                  <form
                    onSubmit={(event) => {
                      void handleSeaServiceSubmit(event);
                    }}
                    className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div className="grid gap-4 md:grid-cols-2">
                      <TextField
                        name="vesselName"
                        isRequired
                        label={PROFILE_COPY.seaService.vesselNameLabel}
                        placeholder={PROFILE_COPY.seaService.vesselNamePlaceholder}
                        value={vesselName}
                        onChange={setVesselName}
                      />
                      <TextField
                        name="companyName"
                        isRequired
                        label={PROFILE_COPY.seaService.companyLabel}
                        placeholder={PROFILE_COPY.seaService.companyPlaceholder}
                        value={companyName}
                        onChange={setCompanyName}
                      />
                      <SelectField
                        name="seaVesselTypeId"
                        isRequired
                        label={PROFILE_COPY.seaService.vesselTypeLabel}
                        placeholder={PROFILE_COPY.seaService.vesselTypePlaceholder}
                        value={seaVesselTypeId}
                        onChange={setSeaVesselTypeId}
                        options={vesselTypes.map((vt) => ({ value: vt.id, label: vt.name }))}
                      />
                      <SelectField
                        name="seaRankId"
                        isRequired
                        label={PROFILE_COPY.seaService.rankLabel}
                        placeholder={PROFILE_COPY.seaService.rankPlaceholder}
                        value={seaRankId}
                        onChange={setSeaRankId}
                        options={ranks.map((r) => ({ value: r.id, label: r.name }))}
                      />
                      <TextField
                        name="fromDate"
                        type="date"
                        isRequired
                        label={PROFILE_COPY.seaService.fromDateLabel}
                        value={fromDate}
                        onChange={setFromDate}
                      />
                      <TextField
                        name="toDate"
                        type="date"
                        label={PROFILE_COPY.seaService.toDateLabel}
                        value={toDate}
                        onChange={setToDate}
                      />
                    </div>

                    {seaError ? <AlertBanner tone="error">{seaError}</AlertBanner> : null}
                    {seaSuccess ? <AlertBanner tone="success">{seaSuccess}</AlertBanner> : null}

                    <div className="flex flex-wrap justify-end gap-2">
                      {editingSeaId ? (
                        <Button type="button" variant="secondary" onPress={resetSeaServiceForm}>
                          {PROFILE_COPY.seaService.cancelEditButton}
                        </Button>
                      ) : null}
                      <Button type="submit" isLoading={seaSaving}>
                        {editingSeaId
                          ? PROFILE_COPY.seaService.updateButton
                          : PROFILE_COPY.seaService.addButton}
                      </Button>
                    </div>
                  </form>

                  {seaServices.length === 0 ? (
                    <p className="text-sm text-[#64748B]">{PROFILE_COPY.seaService.emptyMessage}</p>
                  ) : (
                    <ul className="space-y-2.5">
                      {seaServices.map((item) => (
                        <li
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3"
                        >
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-[#0F172A]">
                                {item.vesselName}
                              </span>
                              <Badge tone="navy">{item.rankName}</Badge>
                              <Badge tone="neutral">{item.vesselTypeName}</Badge>
                            </div>
                            <p className="text-xs text-[#475569]">
                              {item.companyName} · {item.fromDate} –{' '}
                              {item.toDate ?? PROFILE_COPY.seaService.presentLabel}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              size="md"
                              variant="secondary"
                              onPress={() => startEditSeaService(item)}
                            >
                              {PROFILE_COPY.seaService.editButton}
                            </Button>
                            <Button
                              type="button"
                              size="md"
                              variant="danger"
                              onPress={() => {
                                void handleDeleteSeaService(item.id);
                              }}
                            >
                              {PROFILE_COPY.seaService.deleteButton}
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
