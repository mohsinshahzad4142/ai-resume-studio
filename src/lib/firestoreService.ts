import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage, OperationType, handleFirestoreError } from './firebase';
import {
  AIUsageRecord,
  DiscountCoupon,
  ResumeDocument,
  ResumeVersion,
  UserProfile,
} from '../types/resume';

const ADMIN_EMAIL = 'mohsinshahzad4142@gmail.com';

function toIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120) || 'doc-' + Date.now();
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    const isAdminUser = user.email === ADMIN_EMAIL && user.emailVerified;

    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: data.uid,
        email: data.email,
        displayName: data.displayName || user.displayName || 'Creator',
        photoURL: data.photoURL || user.photoURL || '',
        plan: data.plan || 'free',
        credits: typeof data.credits === 'number' ? data.credits : 25,
        role: isAdminUser ? 'admin' : data.role || 'user',
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    }

    if (!user.emailVerified) {
      return {
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || 'Creator',
        photoURL: user.photoURL || '',
        plan: 'free',
        credits: 25,
        role: 'user',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    const payload = {
      uid: user.uid,
      email: (user.email || 'user@example.com').slice(0, 254),
      displayName: (user.displayName || 'Creator').slice(0, 120),
      photoURL: (user.photoURL || '').slice(0, 2048),
      plan: isAdminUser ? 'pro' : 'free',
      credits: isAdminUser ? 500 : 25,
      role: isAdminUser ? 'admin' : 'user',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, payload);

    return {
      uid: payload.uid,
      email: payload.email,
      displayName: payload.displayName,
      photoURL: payload.photoURL,
      plan: payload.plan as 'free' | 'pro',
      credits: payload.credits,
      role: payload.role as 'user' | 'admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeUserResumes(
  uid: string,
  onData: (resumes: ResumeDocument[]) => void,
  onError?: (err: unknown) => void
) {
  const q = query(collection(db, 'resumes'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ResumeDocument[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id,
          ownerId: data.ownerId,
          title: data.title,
          templateId: data.templateId,
          isPublic: Boolean(data.isPublic),
          slug: data.slug || '',
          viewsCount: Number(data.viewsCount || 0),
          atsScore: Number(data.atsScore || 0),
          content: data.content,
          styles: data.styles,
          layout: data.layout,
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
        };
      });
      items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, 'resumes');
    }
  );
}

export async function saveResumeToCloud(resume: ResumeDocument, isNew = false): Promise<void> {
  const safeId = sanitizeId(resume.id);
  const path = `resumes/${safeId}`;
  try {
    const resumeRef = doc(db, 'resumes', safeId);
    const snap = await getDoc(resumeRef);
    const safeTitle = (resume.title || 'Untitled Resume').slice(0, 160);
    const safeSlug = resume.slug ? sanitizeId(resume.slug).slice(0, 100) : '';

    if (!snap.exists() || isNew) {
      await setDoc(resumeRef, {
        id: safeId,
        ownerId: resume.ownerId,
        title: safeTitle,
        templateId: resume.templateId.slice(0, 64),
        isPublic: Boolean(resume.isPublic),
        slug: safeSlug,
        viewsCount: Math.max(0, Math.floor(resume.viewsCount || 0)),
        atsScore: Math.min(100, Math.max(0, Math.floor(resume.atsScore || 0))),
        content: resume.content,
        styles: resume.styles,
        layout: resume.layout,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(resumeRef, {
        title: safeTitle,
        templateId: resume.templateId.slice(0, 64),
        content: resume.content,
        styles: resume.styles,
        layout: resume.layout,
        atsScore: Math.min(100, Math.max(0, Math.floor(resume.atsScore || 0))),
        updatedAt: serverTimestamp(),
      });
    }

    if (resume.isPublic && safeSlug) {
      await syncPublicResume(resume, safeSlug);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function toggleResumePublicSharing(
  resume: ResumeDocument,
  isPublic: boolean,
  slug: string
): Promise<void> {
  const safeId = sanitizeId(resume.id);
  const safeSlug = sanitizeId(slug).slice(0, 100);
  const path = `resumes/${safeId}`;
  try {
    await updateDoc(doc(db, 'resumes', safeId), {
      isPublic,
      slug: safeSlug,
      updatedAt: serverTimestamp(),
    });
    if (isPublic && safeSlug) {
      await syncPublicResume({ ...resume, isPublic: true, slug: safeSlug }, safeSlug);
    } else if (!isPublic && safeSlug) {
      const pubRef = doc(db, 'publicResumes', safeSlug);
      const pubSnap = await getDoc(pubRef);
      if (pubSnap.exists()) {
        await updateDoc(pubRef, {
          isPublic: false,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

async function syncPublicResume(resume: ResumeDocument, safeSlug: string): Promise<void> {
  const pubPath = `publicResumes/${safeSlug}`;
  try {
    const pubRef = doc(db, 'publicResumes', safeSlug);
    const snap = await getDoc(pubRef);
    const payload = {
      slug: safeSlug,
      resumeId: sanitizeId(resume.id),
      ownerId: resume.ownerId,
      title: (resume.title || 'Public Resume').slice(0, 160),
      templateId: resume.templateId.slice(0, 64),
      isPublic: Boolean(resume.isPublic),
      content: resume.content,
      styles: resume.styles,
      layout: resume.layout,
      updatedAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      await setDoc(pubRef, payload);
    } else {
      await updateDoc(pubRef, {
        title: payload.title,
        templateId: payload.templateId,
        isPublic: payload.isPublic,
        content: payload.content,
        styles: payload.styles,
        layout: payload.layout,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, pubPath);
  }
}

export async function fetchPublicResumeBySlug(slug: string): Promise<ResumeDocument | null> {
  const safeSlug = sanitizeId(slug);
  const path = `publicResumes/${safeSlug}`;
  try {
    const snap = await getDoc(doc(db, 'publicResumes', safeSlug));
    if (!snap.exists()) return null;
    const d = snap.data();
    if (!d.isPublic) return null;
    return {
      id: d.resumeId,
      ownerId: d.ownerId,
      title: d.title,
      templateId: d.templateId,
      isPublic: Boolean(d.isPublic),
      slug: d.slug,
      viewsCount: 0,
      atsScore: 0,
      content: d.content,
      styles: d.styles,
      layout: d.layout,
      createdAt: toIso(d.updatedAt),
      updatedAt: toIso(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function deleteResumeFromCloud(resumeId: string, slug?: string): Promise<void> {
  const safeId = sanitizeId(resumeId);
  const path = `resumes/${safeId}`;
  try {
    await deleteDoc(doc(db, 'resumes', safeId));
    if (slug) {
      const safeSlug = sanitizeId(slug);
      try {
        await deleteDoc(doc(db, 'publicResumes', safeSlug));
      } catch {
        // Ignore if public projection did not exist
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createVersionSnapshot(
  resume: ResumeDocument,
  label: string
): Promise<ResumeVersion> {
  const safeResumeId = sanitizeId(resume.id);
  const versionId = sanitizeId(`v-${Date.now()}`);
  const path = `resumes/${safeResumeId}/versions/${versionId}`;
  try {
    await setDoc(doc(db, 'resumes', safeResumeId, 'versions', versionId), {
      id: versionId,
      resumeId: safeResumeId,
      ownerId: resume.ownerId,
      label: label.slice(0, 120),
      templateId: resume.templateId.slice(0, 64),
      content: resume.content,
      styles: resume.styles,
      layout: resume.layout,
      createdAt: serverTimestamp(),
    });
    return {
      id: versionId,
      resumeId: safeResumeId,
      ownerId: resume.ownerId,
      label,
      templateId: resume.templateId,
      content: resume.content,
      styles: resume.styles,
      layout: resume.layout,
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchResumeVersions(resumeId: string, ownerId: string): Promise<ResumeVersion[]> {
  const safeResumeId = sanitizeId(resumeId);
  const path = `resumes/${safeResumeId}/versions`;
  try {
    const q = query(
      collection(db, 'resumes', safeResumeId, 'versions'),
      where('ownerId', '==', ownerId)
    );
    const snap = await getDocs(q);
    const list: ResumeVersion[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id,
        resumeId: data.resumeId,
        ownerId: data.ownerId,
        label: data.label,
        templateId: data.templateId,
        content: data.content,
        styles: data.styles,
        layout: data.layout,
        createdAt: toIso(data.createdAt),
      };
    });
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function logAIUsageAndDeductCredit(
  uid: string,
  currentCredits: number,
  action: string,
  creditsUsed = 1
): Promise<number> {
  const nextCredits = Math.max(0, currentCredits - creditsUsed);
  const usageId = sanitizeId(`ai-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
  try {
    await updateDoc(doc(db, 'users', uid), {
      credits: nextCredits,
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'aiUsage', usageId), {
      id: usageId,
      userId: uid,
      action: action.slice(0, 64),
      model: 'gemini-4-hydrogen',
      creditsUsed,
      createdAt: serverTimestamp(),
    });
    return nextCredits;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export async function upgradeUserPlanToPro(
  uid: string,
  currentCredits: number,
  creditsToAdd = 500
): Promise<number> {
  const nextCredits = Math.min(100000, currentCredits + creditsToAdd);
  try {
    await updateDoc(doc(db, 'users', uid), {
      plan: 'pro',
      credits: nextCredits,
      updatedAt: serverTimestamp(),
    });
    return nextCredits;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function uploadProfilePhotoToStorage(uid: string, file: File): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageRef = ref(storage, `users/${uid}/photos/${Date.now()}_${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

// --- Admin Queries ---
export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: data.uid,
        email: data.email,
        displayName: data.displayName || '',
        photoURL: data.photoURL || '',
        plan: data.plan || 'free',
        credits: Number(data.credits || 0),
        role: data.role || 'user',
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function fetchAllAIUsageAdmin(): Promise<AIUsageRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'aiUsage'), orderBy('createdAt', 'desc'), limit(100))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id,
        userId: data.userId,
        action: data.action,
        model: data.model,
        creditsUsed: Number(data.creditsUsed || 1),
        createdAt: toIso(data.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'aiUsage');
  }
}

export async function fetchAllCouponsAdmin(): Promise<DiscountCoupon[]> {
  try {
    const snap = await getDocs(collection(db, 'coupons'));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id,
        code: data.code,
        discountPercent: Number(data.discountPercent),
        active: Boolean(data.active),
        maxUses: Number(data.maxUses),
        usedCount: Number(data.usedCount || 0),
        createdAt: toIso(data.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'coupons');
  }
}

export async function createCouponAdmin(
  code: string,
  discountPercent: number,
  maxUses: number
): Promise<DiscountCoupon> {
  const id = sanitizeId(code.toUpperCase());
  try {
    await setDoc(doc(db, 'coupons', id), {
      id,
      code: code.toUpperCase().slice(0, 32),
      discountPercent: Math.min(100, Math.max(1, Math.floor(discountPercent))),
      active: true,
      maxUses: Math.max(1, Math.floor(maxUses)),
      usedCount: 0,
      createdAt: serverTimestamp(),
    });
    return {
      id,
      code: code.toUpperCase(),
      discountPercent,
      active: true,
      maxUses,
      usedCount: 0,
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `coupons/${id}`);
  }
}

export async function toggleCouponAdmin(couponId: string, active: boolean): Promise<void> {
  const safeId = sanitizeId(couponId);
  try {
    await updateDoc(doc(db, 'coupons', safeId), { active });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `coupons/${safeId}`);
  }
}

export async function deleteCouponAdmin(couponId: string): Promise<void> {
  const safeId = sanitizeId(couponId);
  try {
    await deleteDoc(doc(db, 'coupons', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `coupons/${safeId}`);
  }
}

export async function validateCouponCode(code: string): Promise<DiscountCoupon | null> {
  const id = sanitizeId(code.trim().toUpperCase());
  try {
    const snap = await getDoc(doc(db, 'coupons', id));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (!data.active || data.usedCount >= data.maxUses) return null;
    return {
      id: data.id,
      code: data.code,
      discountPercent: Number(data.discountPercent),
      active: Boolean(data.active),
      maxUses: Number(data.maxUses),
      usedCount: Number(data.usedCount),
      createdAt: toIso(data.createdAt),
    };
  } catch {
    return null;
  }
}
