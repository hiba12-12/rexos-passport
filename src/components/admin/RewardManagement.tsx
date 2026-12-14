"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Gift, Plus, Pencil, X, UsersRound, UserRound, Layers, CircleCheck, CircleOff, Save, Stamp, Sparkles, Trash2, RefreshCw, LoaderCircle, AlertCircle } from "lucide-react";
import PersonalizedRewards from "@/components/admin/PersonalizedRewards";
import type { Reward } from "@/types/rewards";

type Props = { language: "en" | "ar" };
const translations = {
  en: {
    loading: "Loading rewards...", refresh: "Refresh", loadError: "Unable to load rewards. Please try again.", saveError: "Unable to save the change. Refresh and try again.", delete: "Delete", deleteTitle: "Delete reward?", deleteText: "This removes the reward from future configurations. Previously issued rewards are preserved.", deleted: "Reward deleted successfully.", confirm: "Confirm", saving: "Saving...", invalidEnglish: "Enter English text only.", invalidArabic: "Enter Arabic text only.", empty: "No rewards in the library yet.", defaultWarning: "At least four default rewards are needed for mystery cards. Enable or create more rewards.", personalizedPending: "Personalized rewards will be connected in the next phase.",
    title: "Reward Management",
    subtitle:
      "Create and personalize mystery rewards for your customers.",

    total: "Total Rewards",
    active: "Active Rewards",
    inactive: "Inactive Rewards",

    add: "Add Reward",
    edit: "Edit Reward",
    create: "Create New Reward",
    library: "Reward Library",

    nameEn: "Reward Name — English",
    nameAr: "Reward Name — Arabic",
    descEn: "Description — English",
    descAr: "Description — Arabic",

    save: "Save Reward",
    cancel: "Cancel",
    enable: "Enable",
    disable: "Disable",

    activeStatus: "Active",
    inactiveStatus: "Inactive",
    required: "10 stamps required",

    assignTitle: "Mystery Reward Configuration",
    assignSubtitle:
      "Select four rewards to hide behind the mystery cards.",

    defaultRewards: "Default Rewards",
    personalized: "Personalized Rewards",

    defaultDescription:
      "These rewards are offered to customers without a personalized selection.",

    personalizedDescription:
      "Create a different reward selection for a specific customer.",

    searchCustomer: "Search by name or phone number",
    selectCustomer: "Select Customer",

    selectRewards: "Select Rewards",
    selected: "selected",
    saveAssignment: "Save Configuration",

    assignments: "Personalized Reward Assignments",
    noAssignments: "No personalized rewards yet.",
    noCustomers: "No matching customers found.",

    preview: "Mystery Cards Preview",
    previewDescription:
      "Customers will see four hidden cards and reveal only one.",

    mystery: "MYSTERY REWARD",
    card: "Card",

    success: "Reward saved successfully.",
    assignmentSaved: "Configuration saved in this preview.",
    assignmentRemoved: "Personalized configuration removed.",

    invalid: "Please complete all reward details.",
    selectFour: "Please select exactly four active rewards.",
    chooseCustomer: "Please select a customer.",

    rewardInUse:
      "This reward is assigned to customers. Replace it in their configurations before disabling it.",

    removeAssignment: "Remove personalization",
    confirmRemove:
      "Remove this personalized configuration? The customer will return to the default rewards.",

    updateAssignment: "Edit configuration",
    rewardDisabled: "Reward excluded from default rewards.",

    rewardActivated: "Reward activated successfully.",

    incompleteConfig: "Incomplete configuration. Please select four active rewards.",
  },

  ar: {
    loading: "جارٍ تحميل المكافآت...", refresh: "تحديث", loadError: "تعذر تحميل المكافآت. يرجى المحاولة مرة أخرى.", saveError: "تعذر حفظ التغيير. حدّث البيانات وحاول مجدداً.", delete: "حذف", deleteTitle: "حذف المكافأة؟", deleteText: "ستُحذف المكافأة من الإعدادات المستقبلية مع الاحتفاظ بالمكافآت الصادرة سابقاً.", deleted: "تم حذف المكافأة بنجاح.", confirm: "تأكيد", saving: "جارٍ الحفظ...", invalidEnglish: "أدخل النص باللغة الإنجليزية فقط.", invalidArabic: "أدخل النص باللغة العربية فقط.", empty: "لا توجد مكافآت في المكتبة بعد.", defaultWarning: "يلزم تفعيل أربع مكافآت افتراضية على الأقل للبطاقات المفاجئة. فعّل أو أضف مكافآت أخرى.", personalizedPending: "سيتم ربط المكافآت المخصصة في المرحلة القادمة.",
    title: "إدارة المكافآت",
    subtitle:
      "أنشئ مكافآت مفاجئة وخصصها لعملاء ريكسوس.",

    total: "إجمالي المكافآت",
    active: "المكافآت المفعّلة",
    inactive: "المكافآت غير المفعّلة",

    add: "إضافة مكافأة",
    edit: "تعديل المكافأة",
    create: "إنشاء مكافأة جديدة",
    library: "مكتبة المكافآت",

    nameEn: "اسم المكافأة بالإنجليزية",
    nameAr: "اسم المكافأة بالعربية",
    descEn: "وصف المكافأة بالإنجليزية",
    descAr: "وصف المكافأة بالعربية",

    save: "حفظ المكافأة",
    cancel: "إلغاء",
    enable: "تفعيل",
    disable: "تعطيل",

    activeStatus: "مفعّلة",
    inactiveStatus: "غير مفعّلة",
    required: "تتطلب 10 أختام",

    assignTitle: "إعداد المكافآت المفاجئة",
    assignSubtitle:
      "اختر أربع مكافآت لإخفائها خلف البطاقات.",

    defaultRewards: "المكافآت الافتراضية",
    personalized: "المكافآت المخصصة",

    defaultDescription:
      "تظهر هذه المكافآت للعملاء الذين لم يتم تخصيص مكافآت خاصة لهم.",

    personalizedDescription:
      "حدد مجموعة مكافآت مختلفة لعميل معين.",

    searchCustomer: "ابحث بالاسم أو رقم الهاتف",
    selectCustomer: "اختر العميل",

    selectRewards: "اختر المكافآت",
    selected: "تم اختيارها",
    saveAssignment: "حفظ الإعدادات",

    assignments: "المكافآت المخصصة للعملاء",
    noAssignments: "لا توجد مكافآت مخصصة حتى الآن.",
    noCustomers: "لم يتم العثور على عملاء.",

    preview: "معاينة البطاقات المفاجئة",
    previewDescription:
      "ستظهر للعميل أربع بطاقات مخفية، ويختار بطاقة واحدة فقط.",

    mystery: "مكافأة مفاجئة",
    card: "بطاقة",

    success: "تم حفظ المكافأة بنجاح.",
    assignmentSaved: "تم حفظ الإعدادات في المعاينة.",
    assignmentRemoved: "تم إلغاء تخصيص المكافآت.",

    invalid: "يرجى استكمال جميع بيانات المكافأة.",
    selectFour: "يرجى اختيار أربع مكافآت مفعّلة.",
    chooseCustomer: "يرجى اختيار العميل.",

    rewardInUse:
      "هذه المكافأة مخصصة للعملاء. يرجى استبدالها في الإعدادات قبل تعطيلها.",

    removeAssignment: "إلغاء التخصيص",
    confirmRemove:
      "هل تريد إلغاء التخصيص؟ سيعود العميل إلى المكافآت الافتراضية.",

    updateAssignment: "تعديل التخصيص",
    demo: "معاينة فقط — التغييرات غير محفوظة في قاعدة البيانات.",

    rewardDisabled: "تم استبعاد المكافأة من المكافآت الافتراضية.",

    rewardActivated: "تم تفعيل المكافأة بنجاح.",

    incompleteConfig: "الإعدادات غير مكتملة. يرجى اختيار أربع مكافآت مفعّلة.",
  },
};

const emptyForm = { nameEn: "", nameAr: "", descriptionEn: "", descriptionAr: "" };
type Field = keyof typeof emptyForm;

export default function RewardManagement({ language }: Props) {
  const isArabic = language === "ar";
  const t = translations[language];
  const [target, setTarget] = useState<"default" | "personalized">("default");
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, "invalid" | "invalidEnglish" | "invalidArabic">>>({});
  const [pendingDelete, setPendingDelete] = useState<Reward | null>(null);
  const [notice, setNotice] = useState<keyof typeof t | null>(null);
  const [noticeType, setNoticeType] = useState<"success" | "error">("success");
  const activeRewards = rewards.filter(reward => reward.enabled);
  const rewardName = (reward: Reward) => isArabic ? reward.nameAr : reward.nameEn;
  const rewardDescription = (reward: Reward) => isArabic ? reward.descriptionAr : reward.descriptionEn;

  const loadRewards = useCallback(async () => {
    setLoading(true); setFailed(false);
    try {
      const { data, error } = await createClient().rpc("admin_get_rewards");
      if (error || !Array.isArray(data)) throw new Error(error?.message ?? "Invalid reward data");
      setRewards(data as Reward[]);
    } catch { setFailed(true); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
  const timer = window.setTimeout(() => {
    void loadRewards();
  }, 0);

  return () => window.clearTimeout(timer);
}, [loadRewards]);
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy.current) { setShowForm(false); setPendingDelete(null); setNotice(null); }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, []);

  function openCreateForm() {
    setEditingId(null); setForm(emptyForm); setFieldErrors({}); setNotice(null); setShowForm(true);
  }
  function openEditForm(reward: Reward) {
    setEditingId(reward.id);
    setForm({ nameEn: reward.nameEn, nameAr: reward.nameAr, descriptionEn: reward.descriptionEn, descriptionAr: reward.descriptionAr });
    setFieldErrors({}); setNotice(null); setShowForm(true);
  }
  function closeForm() { if (!busy.current) { setShowForm(false); setNotice(null); } }
  function updateField(field: Field, value: string) {
    setForm(previous => ({ ...previous, [field]: value }));
    setFieldErrors(previous => ({ ...previous, [field]: undefined }));
    setNotice(null);
  }
  function validateForm() {
    const errors: typeof fieldErrors = {};
    for (const field of Object.keys(form) as Field[]) {
      const value = form[field].trim();
      const english = field.endsWith("En");
      if (!value || value.length > (field.startsWith("name") ? 80 : 500)) { errors[field] = "invalid"; continue; }
      const letters = value.match(/\p{L}/gu) ?? [];
      if (english ? (!letters.length || letters.some(letter => !/[A-Za-z]/.test(letter))) : (!/[ء-غف-ي]/.test(value) || letters.some(letter => !/[ء-غف-يـ]/.test(letter)))) {
        errors[field] = english ? "invalidEnglish" : "invalidArabic";
      }
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }
  async function mutate(action: () => PromiseLike<{error: unknown}>, success: keyof typeof t, close?: () => void) {
    if (busy.current || loading || failed) return;
    busy.current = true; setSaving(true); setNotice(null);
    try {
      const { error } = await action();
      if (error) throw error;
      close?.();
      setNoticeType("success"); setNotice(success);
      await loadRewards();
    } catch { setNoticeType("error"); setNotice("saveError"); }
    finally { busy.current = false; setSaving(false); }
  }
  async function saveReward() {
    if (!validateForm()) return;
    await mutate(() => createClient().rpc("admin_save_reward", {
      p_reward_id: editingId, p_name_en: form.nameEn.trim(), p_name_ar: form.nameAr.trim(),
      p_description_en: form.descriptionEn.trim(), p_description_ar: form.descriptionAr.trim(),
    }), "success", () => setShowForm(false));
  }
  async function toggleReward(reward: Reward) {
    await mutate(() => createClient().rpc("admin_set_reward_enabled", { p_reward_id: reward.id, p_enabled: !reward.enabled }), reward.enabled ? "rewardDisabled" : "rewardActivated");
  }
  async function deleteReward() {
    if (!pendingDelete) return;
    await mutate(() => createClient().rpc("admin_delete_reward", { p_reward_id: pendingDelete.id }), "deleted", () => setPendingDelete(null));
  }
  return (
    <div
      dir={isArabic ? "rtl" : "ltr"}
      className="reward-management"
    >
      {/* Page heading */}

      <div className="reward-management-header">
        <section className="admin-page-heading">
          <h1 className="customer-greeting">
            {t.title}
          </h1>

          <p>{t.subtitle}</p>
        </section>

        <button
          type="button"
          onClick={openCreateForm}
          disabled={loading || saving || failed}
          className="gold-button flex items-center justify-center gap-2"
        >
          <Plus size={18} strokeWidth={1.5} />
          {t.add}
        </button>
      </div>

      <button type="button" disabled={loading || saving || showForm || !!pendingDelete} onClick={() => { setNotice(null); void loadRewards(); }} className="outline-button flex items-center justify-center gap-2"><RefreshCw size={16} className={loading ? "animate-spin" : ""}/>{t.refresh}</button>
      {loading ? <p role="status" className="text-sm text-muted">{t.loading}</p> : failed ? <p role="alert" className="text-sm text-muted">{t.loadError}</p> : <>
      {/* Statistics */}

      <div className="reward-stats-grid">
        {[
          {
            Icon: Layers,
            title: t.total,
            value: rewards.length,
          },
          {
            Icon: CircleCheck,
            title: t.active,
            value: activeRewards.length,
          },
          {
            Icon: CircleOff,
            title: t.inactive,
            value: rewards.length - activeRewards.length,
          },
        ].map(({ Icon, title, value }) => (
          <div
            key={title}
            className="admin-stat-card"
          >
            <Icon
              size={22}
              strokeWidth={1.5}
              className="text-gold"
            />

            <p>{title}</p>

            <span className="admin-stat-value">
              {value}
            </span>
          </div>
        ))}
      </div>

      {/* Reward library */}

      <section>
        <h2 className="admin-section-title mb-5">
          {t.library}
        </h2>

        {rewards.length === 0 && <p className="text-sm text-muted">{t.empty}</p>}
        <div className="reward-library-grid">
          {rewards.map((reward) => (
            <article
              key={reward.id}
              className={`reward-library-card ${
                !reward.enabled
                  ? "reward-library-inactive"
                  : ""
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="reward-library-icon">
                  <Gift size={26} strokeWidth={1.4} />
                </div>

                <span
                  className={`reward-status ${
                    reward.enabled
                      ? "reward-status-active"
                      : ""
                  }`}
                >
                  <span />

                  {reward.enabled
                    ? t.activeStatus
                    : t.inactiveStatus}
                </span>
              </div>

              <h3 className="reward-library-title">
                {rewardName(reward)}
              </h3>

              <p className="reward-library-description">
                {rewardDescription(reward)}
              </p>

              <div className="flex items-center gap-2 text-xs text-muted">
                <Stamp
                  size={16}
                  className="text-gold"
                />

                {t.required}
              </div>

              <div className="reward-library-actions">
                <button
                  type="button"
                  onClick={() => openEditForm(reward)}
                  disabled={saving}
                  className="reward-small-button"
                >
                  <Pencil size={15} />
                  {t.edit}
                </button>

                <button
                  type="button"
                  onClick={() => void toggleReward(reward)}
                  disabled={saving}
                  className="reward-small-button"
                >
                  {reward.enabled ? (
                    <CircleOff size={15} />
                  ) : (
                    <CircleCheck size={15} />
                  )}

                  {reward.enabled
                    ? t.disable
                    : t.enable}
                </button>
                <button type="button" disabled={saving} onClick={() => { setNotice(null); setPendingDelete(reward); }} className="reward-small-button" aria-label={`${t.delete}: ${rewardName(reward)}`}><Trash2 size={15}/>{t.delete}</button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="luxury-card admin-panel">
        <h2 className="admin-section-title mb-4">{t.assignTitle}</h2>
        <div className="reward-target-tabs">
          <button type="button" disabled={saving} onClick={() => setTarget("default")} className={target === "default" ? "reward-target-active" : ""} aria-pressed={target === "default"}><UsersRound size={18}/>{t.defaultRewards}</button>
          <button type="button" disabled={saving} onClick={() => setTarget("personalized")} className={target === "personalized" ? "reward-target-active" : ""} aria-pressed={target === "personalized"}><UserRound size={18}/>{t.personalized}</button>
        </div>
        {target === "default" ? <>
        <p className="mt-4 text-sm text-muted">{t.defaultDescription}</p>
        <div className="reward-selection-grid mt-5">
          {activeRewards.map(reward => <div key={reward.id} className="reward-select-option reward-option-selected"><Gift size={21} className="text-gold"/><span className="flex-1 text-start">{rewardName(reward)}</span><CircleCheck size={16}/></div>)}
        </div>
        {activeRewards.length < 4 && <p role="status" className="mt-4 flex items-center gap-2 text-sm text-[#e3a49a]"><AlertCircle size={17}/>{t.defaultWarning}</p>}
        </> : <PersonalizedRewards language={language} rewards={rewards} />}
      </section>
      {/* Mystery cards preview */}

      <section className="luxury-card admin-panel">
        <div className="flex items-center gap-3">
          <Sparkles
            size={23}
            strokeWidth={1.5}
            className="text-gold"
          />

          <h2 className="admin-section-title">
            {t.preview}
          </h2>
        </div>

        <p className="mt-3 text-sm text-muted">
          {t.previewDescription}
        </p>

        <div className="mystery-preview-grid">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="mystery-card-back"
            >
              <div className="mystery-card-inner">
                <span className="mystery-question">
                  ?
                </span>

                <span
                  dir="ltr"
                  className="mystery-brand"
                >
                  REXOS
                </span>

                <span className="mystery-card-caption">
                  {t.mystery}
                </span>

                <span className="mystery-card-number">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      </>}
      {notice && !showForm && !pendingDelete && <div role="status" className={`cashier-notice ${noticeType === "success" ? "cashier-notice-success" : "cashier-notice-error"}`}>{t[notice]}</div>}
      {/* Add / Edit Reward Modal */}

      {showForm && (
        <div
          className="passport-modal-overlay"
          onClick={closeForm}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={
              editingId ? t.edit : t.create
            }
            className="passport-modal reward-editor-modal"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <button
              type="button"
              aria-label={t.cancel}
              disabled={saving}
              onClick={closeForm}
              className="modal-close"
            >
              <X size={22} />
            </button>

            <h2 className="admin-section-title mb-6">
              {editingId ? t.edit : t.create}
            </h2>

            <form
              className="flex flex-col gap-5"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                void saveReward();
              }}
            >
              <div className="admin-form-grid">

                {/* English name */}

                <div>
                  <label
                    htmlFor="mysteryNameEn"
                    className="cashier-field-label"
                  >
                    {t.nameEn}
                  </label>

                  <div className="luxury-input flex items-center px-4">
                    <input
                      id="mysteryNameEn"
                      dir="ltr"
                      value={form.nameEn}
                      onChange={(event) => updateField("nameEn", event.target.value)}
                      disabled={saving}
                      aria-invalid={!!fieldErrors.nameEn}
                      maxLength={80}
                      required
                    />
                  </div>
                  {fieldErrors.nameEn && <p role="alert" className="mt-2 text-xs text-[#e3a49a]">{t[fieldErrors.nameEn]}</p>}
                </div>

                {/* Arabic name */}

                <div>
                  <label
                    htmlFor="mysteryNameAr"
                    className="cashier-field-label"
                  >
                    {t.nameAr}
                  </label>

                  <div className="luxury-input flex items-center px-4">
                    <input
                      id="mysteryNameAr"
                      dir="rtl"
                      value={form.nameAr}
                      onChange={(event) => updateField("nameAr", event.target.value)}
                      disabled={saving}
                      aria-invalid={!!fieldErrors.nameAr}
                      maxLength={80}
                      required
                    />
                  </div>
                  {fieldErrors.nameAr && <p role="alert" className="mt-2 text-xs text-[#e3a49a]">{t[fieldErrors.nameAr]}</p>}
                </div>

                {/* English description */}

                <div>
                  <label
                    htmlFor="mysteryDescEn"
                    className="cashier-field-label"
                  >
                    {t.descEn}
                  </label>

                  <textarea
                    id="mysteryDescEn"
                    dir="ltr"
                    className="admin-textarea"
                    value={form.descriptionEn}
                    onChange={(event) => updateField("descriptionEn", event.target.value)}
                      disabled={saving}
                      aria-invalid={!!fieldErrors.descriptionEn}
                    maxLength={500}
                    required
                  />
                  {fieldErrors.descriptionEn && <p role="alert" className="mt-2 text-xs text-[#e3a49a]">{t[fieldErrors.descriptionEn]}</p>}
                </div>

                {/* Arabic description */}

                <div>
                  <label
                    htmlFor="mysteryDescAr"
                    className="cashier-field-label"
                  >
                    {t.descAr}
                  </label>

                  <textarea
                    id="mysteryDescAr"
                    dir="rtl"
                    className="admin-textarea"
                    value={form.descriptionAr}
                    onChange={(event) => updateField("descriptionAr", event.target.value)}
                      disabled={saving}
                      aria-invalid={!!fieldErrors.descriptionAr}
                    maxLength={500}
                    required
                  />
                  {fieldErrors.descriptionAr && <p role="alert" className="mt-2 text-xs text-[#e3a49a]">{t[fieldErrors.descriptionAr]}</p>}
                </div>

              </div>

              {notice && (
                <p role="status" className="text-sm text-gold-light">
                  {t[notice]}
                </p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="gold-button flex items-center justify-center gap-2"
                >
                  <Save size={17} />
                  {saving ? t.saving : t.save}
                </button>

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="outline-button"
                >
                  {t.cancel}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      {pendingDelete && (
        <div className="passport-modal-overlay" onClick={() => { if (!busy.current) { setPendingDelete(null); setNotice(null); } }}>
          <section role="dialog" aria-modal="true" aria-label={t.deleteTitle} className="passport-modal reward-delete-modal text-center" onClick={event => event.stopPropagation()}>
            <Trash2 size={32} className="mx-auto mb-4 text-[#e3a49a]"/>
            <h2 className="admin-section-title">{t.deleteTitle}</h2>
            <p className="mt-3 text-gold-light">{rewardName(pendingDelete)}</p>
            <p className="mt-3 text-sm text-muted leading-6">{t.deleteText}</p>
            {notice && <p role="alert" className="mt-3 text-sm text-[#e3a49a]">{t[notice]}</p>}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button type="button" disabled={saving} onClick={() => void deleteReward()} className="gold-button">{saving ? t.saving : t.confirm}</button>
              <button type="button" disabled={saving} onClick={() => { setPendingDelete(null); setNotice(null); }} className="outline-button">{t.cancel}</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
