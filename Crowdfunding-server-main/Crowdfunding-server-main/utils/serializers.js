export const serializeUser = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    name: row.name,
    email: row.email,
    photoURL: row.photo_url || "",
    role: row.role,
    credits: Number(row.credits ?? 0),
    provider: row.provider,
    isVerified: Boolean(row.is_verified),
    refreshTokenVersion: Number(row.refresh_token_version ?? 0),
    plan: row.plan || "Free",
    stripeCustomerId: row.stripe_customer_id || "",
    stripeSubscriptionId: row.stripe_subscription_id || "",
    planRenewsAt: row.plan_renews_at || null,
    referralCode: row.referral_code || "",
    referredBy: row.referred_by_email || "",
    createdAt: row.created_at,
  };
};

export const serializeCampaign = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    campaign_title: row.campaign_title,
    campaign_story: row.campaign_story,
    category: row.category_name ?? row.category,
    category_id: row.category_id,
    funding_goal: Number(row.funding_goal),
    minimum_Contribution: Number(row.minimum_contribution),
    deadline: row.deadline,
    reward_info: row.reward_info,
    campaign_image_url: row.campaign_image_url,
    creator_id: row.creator_id,
    creator_name: row.creator_name,
    creator_email: row.creator_email,
    amount_raised: Number(row.amount_raised ?? 0),
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

export const serializeContribution = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    campaign_id: row.campaign_id,
    campaign_title: row.campaign_title,
    Contribution_amount: Number(row.contribution_amount),
    Supporter_email: row.supporter_email,
    Supporter_name: row.supporter_name,
    creator_name: row.creator_name,
    creator_email: row.creator_email,
    current_date: row.contributed_at,
    status: row.status,
  };
};

export const serializePayment = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    email: row.email,
    credits: Number(row.credits),
    amount: Number(row.amount),
    transactionId: row.transaction_id,
    date: row.paid_at,
  };
};

export const serializeWithdrawal = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    creator_email: row.creator_email,
    creator_name: row.creator_name,
    withdrawal_credit: Number(row.withdrawal_credit),
    withdrawal_amount: Number(row.withdrawal_amount),
    gross_amount: Number(row.gross_amount ?? 0),
    platform_fee: Number(row.platform_fee ?? 0),
    plan_at_withdrawal: row.plan_at_withdrawal || "Free",
    payment_system: row.payment_system,
    account_number: row.account_number,
    withdraw_date: row.withdraw_date,
    status: row.status,
    approvedAt: row.approved_at || null,
  };
};

export const serializeNotification = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    message: row.message,
    toEmail: row.to_email,
    actionRoute: row.action_route,
    isRead: Boolean(row.is_read),
    time: row.created_at,
  };
};

export const serializeCampaignUpdate = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    campaign: row.campaign_id,
    authorEmail: row.author_email,
    title: row.title,
    body: row.body,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

export const serializeCampaignComment = (row, reactions = []) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    campaign: row.campaign_id,
    authorEmail: row.author_email,
    authorName: row.author_name,
    body: row.body,
    reactions,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

export const serializeCreatorVerification = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    email: row.email,
    documentType: row.document_type,
    documentReference: row.document_reference,
    status: row.status,
    reviewedBy: row.reviewer_email || null,
    reviewedAt: row.reviewed_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

export const serializeReport = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    campaign_id: row.campaign_id,
    campaign_title: row.campaign_title,
    reporter_name: row.reporter_name,
    reporter_email: row.reporter_email,
    reason: row.reason,
    date: row.reported_at,
  };
};

export const serializeSupportTicket = (row, replies = []) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    email: row.email,
    subject: row.subject,
    message: row.message,
    status: row.status,
    replies,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

export const serializeAuditLog = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    actor_email: row.actor_email,
    actor_role: row.actor_role,
    action: row.action,
    target: row.target,
    details: row.details,
    time: row.logged_at,
  };
};
