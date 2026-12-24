import type { CategoryId, Language } from '../types';

export const CATEGORY_IDS: CategoryId[] = [
  'all',
  'open-entry',
  'cutest-pets',
  'best-creators',
  'streetwear',
  'photography',
  'gaming',
  'talent',
];

export interface TranslationDict {
  brand: string;
  nav: {
    categories: string;
    podium: string;
    leaderboard: string;
    rules: string;
    admin: string;
    enterFree: string;
    langToggle: string;
    menuOpen: string;
    menuClose: string;
  };
  hero: {
    kicker: string;
    headlineLine1: string;
    headlineLine2: string;
    prizeBanner: string;
    prizeSubBanner: string;
    subheading: string;
    exploreCta: string;
    enterCta: string;
    countdownTitle: string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
    eligibilityNote: string;
    liveStatsEntries: string;
    liveStatsVotes: string;
    liveStatsCategories: string;
    liveStatsPrize: string;
    sceneHint: string;
  };
  vault: {
    kicker: string;
    title: string;
    subtitle: string;
    prizeLabel: string;
    scheduleLabel: string;
    eligibilityLabel: string;
    verificationLabel: string;
    verificationBody: string;
    termsAction: string;
    coinCaption: string;
    cycleEnds: string;
  };
  categories: {
    kicker: string;
    title: string;
    subtitle: string;
    items: Record<CategoryId, string>;
    showingCount: string;
    openSlotLabel: string;
    openSlotTitle: string;
    openSlotCta: string;
    demoTag: string;
    voteBtn: string;
    shareBtn: string;
    votesUnit: string;
    emptyTitle: string;
    emptyBody: string;
    resetFilter: string;
    searchPlaceholder: string;
  };
  podium: {
    kicker: string;
    title: string;
    subtitle: string;
    first: string;
    second: string;
    third: string;
    leaderBadge: string;
    voteNow: string;
  };
  rising: {
    kicker: string;
    title: string;
    subtitle: string;
    momentumLabel: string;
    referralsLabel: string;
    participateCallout: string;
    participateCalloutSub: string;
  };
  leaderboard: {
    kicker: string;
    title: string;
    subtitle: string;
    rank: string;
    contestant: string;
    category: string;
    votes: string;
    referrals: string;
    action: string;
    sortVotes: string;
    sortReferrals: string;
    sortRecent: string;
    vote: string;
    share: string;
  };
  how: {
    kicker: string;
    title: string;
    subtitle: string;
    steps: Array<{
      number: string;
      title: string;
      body: string;
    }>;
  };
  rules: {
    kicker: string;
    title: string;
    subtitle: string;
    items: Array<{
      title: string;
      body: string;
    }>;
    backendNoticeTitle: string;
    backendNoticeBody: string;
  };
  faq: {
    kicker: string;
    title: string;
    items: Array<{
      q: string;
      a: string;
    }>;
  };
  votingModal: {
    close: string;
    rankPrefix: string;
    demoDisclaimer: string;
    castVote: string;
    votedCooldown: string;
    shareSectionTitle: string;
    shareUrlLabel: string;
    copyLink: string;
    copied: string;
    whatsapp: string;
    facebook: string;
    twitter: string;
    telegram: string;
    downloadCard: string;
    cardSaved: string;
    referralsText: string;
    sharesText: string;
    localLimitNote: string;
    shareMessageTemplate: string;
  };
  spotlight: {
    kicker: string;
    verifiedVoteBtn: string;
    verifyingLabel: string;
    verifyingSub: string;
    verifiedDoneBtn: string;
    viewPodiumBtn: string;
    backToAllBtn: string;
    voteOthersBtn: string;
    shareHeadline: string;
    pointsAddedBurst: string;
    deviceAlreadyVerified: string;
  };
  uploadModal: {
    kicker: string;
    title: string;
    subtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    cityLabel: string;
    cityPlaceholder: string;
    categoryLabel: string;
    bioLabel: string;
    bioPlaceholder: string;
    photoLabel: string;
    photoHint: string;
    choosePhoto: string;
    removePhoto: string;
    submit: string;
    cancel: string;
    validationName: string;
    validationCity: string;
    validationBio: string;
    validationPhotoRequired: string;
    validationPhotoSize: string;
    dropzoneTitle: string;
    dropzoneSubtitle: string;
    localPreviewNote: string;
    successToast: string;
  };
  admin: {
    title: string;
    subtitle: string;
    close: string;
    lock: string;
    previewBanner: string;
    setupTitle: string;
    setupBody: string;
    setupPlaceholder: string;
    setupConfirmPlaceholder: string;
    setupSubmit: string;
    unlockTitle: string;
    unlockBody: string;
    unlockPlaceholder: string;
    unlockSubmit: string;
    wrongPasscode: string;
    shortPasscode: string;
    mismatchPasscode: string;
    tabs: {
      entries: string;
      integrity: string;
      settings: string;
      analytics: string;
      ads: string;
    };
    actions: {
      approve: string;
      reject: string;
      hide: string;
      restore: string;
      edit: string;
      delete: string;
      replacePhoto: string;
      addContestant: string;
      saveChanges: string;
      cancel: string;
      clearFlag: string;
      resetVotes: string;
      clearAllDemo: string;
    };
    demoAutoHiddenNote: string;
    noDemoRemaining: string;
    status: {
      approved: string;
      pending: string;
      rejected: string;
      hidden: string;
    };
    integrityEmpty: string;
    integrityFlaggedHeading: string;
    settingsSaved: string;
    prizeAmountLabel: string;
    seasonLabel: string;
    startDateLabel: string;
    endDateLabel: string;
    cooldownHoursLabel: string;
    maxVotesLabel: string;
    eligibilityLabel: string;
    analyticsVisits: string;
    analyticsVotes: string;
    analyticsReferrals: string;
    analyticsShares: string;
    analyticsTopReferrers: string;
    analyticsByCategory: string;
    adPolicyNote: string;
    adModeLabels: {
      disabled: string;
      preview: string;
      adsense: string;
      adsterra: string;
    };
    adUnitPlaceholder: string;
    firebaseGuideTitle: string;
    firebaseGuideBody: string;
  };
  ads: {
    label: string;
    placementNames: Record<string, string>;
    previewCopy: string;
  };
  footer: {
    tagline: string;
    rights: string;
    disclaimer: string;
    navTitle: string;
    legalTitle: string;
    adminLink: string;
    rulesLink: string;
    faqLink: string;
    backToTop: string;
  };
  toasts: {
    voteSuccess: string;
    voteCooldown: string;
    referralTracked: string;
    linkCopied: string;
    entryUpdated: string;
    entryDeleted: string;
    photoUpdated: string;
    flagCleared: string;
    adUpdated: string;
    localReset: string;
    syncFallback: string;
    photoStorageNote: string;
    demoCleared: string;
  };
}

export const translations: Record<Language, TranslationDict> = {
  en: {
    brand: 'VoteVibeLive',
    nav: {
      categories: 'Categories',
      podium: 'Podium',
      leaderboard: 'Leaderboard',
      rules: 'Rules',
      admin: 'Admin',
      enterFree: 'Participate',
      langToggle: 'हिंदी',
      menuOpen: 'Open menu',
      menuClose: 'Close menu',
    },
    hero: {
      kicker: 'Global Community Voting Championship',
      headlineLine1: 'THE WORLD VOTES.',
      headlineLine2: 'ONE CHAMPION RISES.',
      prizeBanner: 'WIN $100 USD IN 15 DAYS',
      prizeSubBanner: 'Verified winner payout after official eligibility and vote integrity review.',
      subheading:
        'Join the global competition. Share your profile, collect community votes, and compete for the $100 championship prize.',
      exploreCta: 'Explore Voting',
      enterCta: 'Participate',
      countdownTitle: 'Championship Countdown',
      days: 'Days',
      hours: 'Hours',
      minutes: 'Min',
      seconds: 'Sec',
      eligibilityNote:
        '18+ or guardian consent required where applicable. Contest dates, rules, and payout terms apply. No purchase required.',
      liveStatsEntries: 'Active Contestants',
      liveStatsVotes: 'Total Vote Points',
      liveStatsCategories: 'Categories',
      liveStatsPrize: 'Top Prize',
      sceneHint: 'Move pointer to orbit 3D globe',
    },
    vault: {
      kicker: 'Championship Prize Vault',
      title: 'WIN $100 USD. THE WORLD DECIDES.',
      subtitle:
        'Transparent prize terms, published cycle dates, and community-driven rankings across six creative categories.',
      prizeLabel: 'Championship Award',
      scheduleLabel: 'Competition Window',
      eligibilityLabel: 'Entry Fee & Access',
      verificationLabel: 'Payout Verification',
      verificationBody:
        'Prize payouts are issued only after the 15-day window closes and entries pass eligibility and anti-abuse review. Fictional demo profiles are excluded from winning.',
      termsAction: 'Read Eligibility Terms',
      coinCaption: 'Interactive 3D Championship Medallion',
      cycleEnds: 'Cycle closes',
    },
    categories: {
      kicker: 'Live Competition',
      title: 'Discover & Vote for Contestants',
      subtitle:
        'Explore active entries across every category or upload any photo as an Open Entry in seconds.',
      items: {
        all: 'All Entries',
        'open-entry': 'Open Entry',
        'cutest-pets': 'Cutest Pets',
        'best-creators': 'Best Creators',
        streetwear: 'Streetwear',
        photography: 'Photography',
        gaming: 'Gaming',
        talent: 'Talent',
      },
      showingCount: 'Showing',
      openSlotLabel: 'Open Entry',
      openSlotTitle: 'Click Here to Participate',
      openSlotCta: 'Participate',
      demoTag: 'DEMO',
      voteBtn: 'Vote',
      shareBtn: 'Share',
      votesUnit: 'Vote Points',
      emptyTitle: 'No contestants match this filter',
      emptyBody: 'Try switching categories or clearing your search query.',
      resetFilter: 'Show All Categories',
      searchPlaceholder: 'Search name or city',
    },
    podium: {
      kicker: 'Top 3 Winners Podium',
      title: 'Leading The Global Standings',
      subtitle: 'Strictly sorted by Vote Points descending. Every verified vote adds +100 Vote Points instantly.',
      first: '1st Place · Gold',
      second: '2nd Place · Silver',
      third: '3rd Place · Bronze',
      leaderBadge: 'Current Leader',
      voteNow: 'Open Ballot',
    },
    rising: {
      kicker: 'Rising Contenders',
      title: 'Rank #4+ Contenders Chasing The Podium',
      subtitle: 'Sorted live by Vote Points descending. Cast verified votes (+100 Vote Points) to propel them into the Top 3.',
      momentumLabel: 'Vote Points',
      referralsLabel: 'Referrals',
      participateCallout: 'Click Here to Participate • Win $100 USD',
      participateCalloutSub: 'Upload any photo with your name to start with 100 Vote Points on the live grid.',
    },
    leaderboard: {
      kicker: 'Global Leaderboard',
      title: 'Live Standings & Share Reach',
      subtitle: 'Sorted strictly by Vote Points descending by default. Every verified vote adds +100 Vote Points.',
      rank: 'Rank',
      contestant: 'Contestant',
      category: 'Category',
      votes: 'Vote Points',
      referrals: 'Referrals',
      action: 'Actions',
      sortVotes: 'By Vote Points',
      sortReferrals: 'By Referrals',
      sortRecent: 'By Momentum',
      vote: 'Vote',
      share: 'Share',
    },
    how: {
      kicker: 'How It Works',
      title: 'Three Steps From Entry to Championship',
      subtitle: 'Built as a share-first platform with zero visitor account friction.',
      steps: [
        {
          number: '01',
          title: 'Enter Free in Seconds',
          body: 'Submit your name, city, category, and photo through the upload form to claim one of the open showcase slots.',
        },
        {
          number: '02',
          title: 'Share Your Unique Link',
          body: 'Every contestant receives a direct URL (votevibelive.com/?id=...) ready for WhatsApp, Facebook, X, and Telegram.',
        },
        {
          number: '03',
          title: 'Climb & Compete for $100 USD',
          body: 'Visitors vote directly without logging in. After the 15-day window closes, eligible top standings undergo final payout review.',
        },
      ],
    },
    rules: {
      kicker: 'Rules & Eligibility',
      title: 'Transparent Competition Terms',
      subtitle: 'Clear dates, honest demo labeling, and plain-language voting standards.',
      items: [
        {
          title: 'Free Entry & Eligibility',
          body: 'No purchase or payment is required to enter or vote. Entrants must hold rights to the photo they submit and comply with local age and sweepstakes rules.',
        },
        {
          title: 'Prize & Payout Verification',
          body: 'The $100 USD championship prize is awarded to the verified eligible winner following the 15-day cycle. Demo profiles are clearly labeled and cannot claim real prizes.',
        },
        {
          title: 'Fair Voting Policy',
          body: 'Artificial votes, automated scripts, or deceptive link farms violate competition rules. Entries with suspicious vote spikes may be paused for manual admin review.',
        },
        {
          title: 'Content & Safety Standards',
          body: 'Submissions must be respectful, safe for all audiences, and free of copyright violations. Administrators may hide or remove entries that violate guidelines.',
        },
      ],
      backendNoticeTitle: 'Firebase Firestore & Security Notice',
      backendNoticeBody:
        'VoteVibeLive is connected to Cloud Firestore project "votevibelive" for real-time entries, votes, referrals, and settings sync (with localStorage cache fallback if offline or blocked by rules). Before launching a real public prize contest, apply the reference /firestore.rules in your Firebase Console, restrict admin writes with Firebase Auth UIDs, and enforce vote limits server-side via Cloud Functions.',
    },
    faq: {
      kicker: 'FAQ',
      title: 'Frequently Asked Questions',
      items: [
        {
          q: 'Do voters need to create an account or log in?',
          a: 'No. Regular visitors can browse contestants, share links, and vote without registering. Only administrators authenticate to manage entries, review votes, and update settings.',
        },
        {
          q: 'Are the six initial contestants real competitors?',
          a: 'No. Cooper, Chloe, Milo, Sienna, Liam, and Ava are clearly labeled DEMO profiles created with illustrative imagery to preview the layout and voting flow. They are not real competition entrants.',
        },
        {
          q: 'How do unique contestant sharing links work?',
          a: 'Each profile gets a direct URL formatted as ?id=CONTESTANT_ID. Opening that link automatically displays the contestant ballot modal and records a referral visit.',
        },
        {
          q: 'How are advertisements kept unobtrusive?',
          a: 'All eleven responsive ad containers sit in clearly separated bands labeled Advertisement Slot (including two policy-safe bands on each contestant spotlight page). None overlap voting or upload buttons, auto-refresh artificially, or force impressions.',
        },
        {
          q: 'Can I switch between English and Hindi?',
          a: 'Yes. Use the language toggle in the header to switch every headline, button, modal, category, rule, and admin label between English (US) and Hindi (हिंदी). Your choice persists automatically.',
        },
      ],
    },
    votingModal: {
      close: 'Close modal',
      rankPrefix: 'Live Rank',
      demoDisclaimer: 'DEMO Profile — Illustrative sample entry, not eligible for real prize payout.',
      castVote: '👑 Vote {name}',
      votedCooldown: '✓ Voted for {name}',
      shareSectionTitle: 'Share-First Boost (WhatsApp & Social)',
      shareUrlLabel: 'Unique Shareable URL',
      copyLink: 'Copy Link',
      copied: 'Copied',
      whatsapp: 'WhatsApp',
      facebook: 'Facebook',
      twitter: 'X',
      telegram: 'Telegram',
      downloadCard: 'Download Share Card',
      cardSaved: 'Share card downloaded',
      referralsText: 'referrals',
      sharesText: 'shares',
      localLimitNote:
        'Votes sync live to Firebase Firestore with a browser cooldown check. Production contests require server-side vote validation.',
      shareMessageTemplate:
        'Vote for {name} ({city}) in VoteVibeLive ({category})! Help climb the global leaderboard for the $100 USD championship:',
    },
    spotlight: {
      kicker: 'Official Shareable Ballot',
      verifiedVoteBtn: '👑 Vote {name}',
      verifyingLabel: 'Verifying genuine human vote...',
      verifyingSub: 'Adding +100 Vote Points to Firebase Firestore after this quick check.',
      verifiedDoneBtn: '✓ Voted for {name}',
      viewPodiumBtn: 'View Updated 3D Podium',
      backToAllBtn: 'Back to All Contestants',
      voteOthersBtn: '🔥 Vote Others',
      shareHeadline: 'Share This Ballot',
      pointsAddedBurst: '+100 Vote Points Added!',
      deviceAlreadyVerified: '🛡️ Vote Already Verified from this Device',
    },
    uploadModal: {
      kicker: 'Open Entry · Free',
      title: 'Participate in Seconds',
      subtitle: 'Enter your name and upload any photo — no category restriction.',
      nameLabel: 'Your Name',
      namePlaceholder: 'e.g. Mateo or Luna',
      cityLabel: 'City (Optional)',
      cityPlaceholder: 'e.g. Seattle, WA',
      categoryLabel: 'Category',
      bioLabel: 'Short Bio (Optional)',
      bioPlaceholder: 'Tell voters what makes this entry stand out.',
      photoLabel: 'Upload Photo',
      photoHint: 'PNG, JPG, or WebP · Click the box below to choose any photo.',
      choosePhoto: 'Choose Photo',
      removePhoto: 'Remove Photo',
      submit: 'Participate',
      cancel: 'Cancel',
      validationName: 'Please enter a name between 2 and 40 characters.',
      validationCity: 'Please enter a city between 2 and 45 characters.',
      validationBio: 'Please write a short bio between 10 and 180 characters.',
      validationPhotoRequired: 'Please upload a photo to participate.',
      validationPhotoSize: 'Photo file is too large. Choose an image under 6 MB.',
      dropzoneTitle: 'Click to Upload Any Photo',
      dropzoneSubtitle: 'PNG, JPG, or WebP · Instant preview',
      localPreviewNote:
        'Entries and photos sync in real time to Firebase Firestore ("votevibelive") under Open Entry.',
      successToast: 'You are live with 100 starting Vote Points! Share your link to climb fast.',
    },
    admin: {
      title: 'Admin Console',
      subtitle: 'Manage entries, review vote integrity, edit dates & prize terms, and configure all 11 ad placements.',
      close: 'Close Admin',
      lock: 'Lock Console',
      previewBanner:
        'Connected to Firebase Firestore ("votevibelive") for real-time sync. This console gate currently uses a local SHA-256 passcode; enable Firebase Auth admin UIDs and publish /firestore.rules in your Firebase Console before public launch.',
      setupTitle: 'First-Run Admin Setup',
      setupBody:
        'No admin passcode exists yet in this browser. Create a local passcode (minimum 6 characters) to unlock the Admin Console.',
      setupPlaceholder: 'Create passcode (6+ characters)',
      setupConfirmPlaceholder: 'Confirm passcode',
      setupSubmit: 'Set Passcode & Open Console',
      unlockTitle: 'Administrator Verification',
      unlockBody: 'Enter your configured local admin passcode to access moderation and competition controls.',
      unlockPlaceholder: 'Enter passcode',
      unlockSubmit: 'Unlock Console',
      wrongPasscode: 'Passcode did not match. Please try again.',
      shortPasscode: 'Passcode must be at least 6 characters long.',
      mismatchPasscode: 'Passcodes do not match.',
      tabs: {
        entries: 'Entries',
        integrity: 'Vote Review',
        settings: 'Competition',
        analytics: 'Referrals & Analytics',
        ads: 'Ad Placements',
      },
      actions: {
        approve: 'Approve',
        reject: 'Reject',
        hide: 'Hide',
        restore: 'Restore',
        edit: 'Edit',
        delete: 'Delete',
        replacePhoto: 'Replace Photo',
        addContestant: 'Add Entry',
        saveChanges: 'Save Changes',
        cancel: 'Cancel',
        clearFlag: 'Clear Flag',
        resetVotes: 'Reset Votes',
        clearAllDemo: 'Clear All DEMO Entries',
      },
      demoAutoHiddenNote:
        '3+ real user photos are live — DEMO entries are automatically hidden from public views and ready to clear.',
      noDemoRemaining: 'No DEMO entries remaining.',
      status: {
        approved: 'Approved',
        pending: 'Pending',
        rejected: 'Rejected',
        hidden: 'Hidden',
      },
      integrityEmpty: 'No suspicious vote bursts flagged in the current session.',
      integrityFlaggedHeading: 'Flagged Rapid-Vote Activity',
      settingsSaved: 'Competition settings saved.',
      prizeAmountLabel: 'Prize Amount (USD)',
      seasonLabel: 'Cycle Label',
      startDateLabel: 'Start Date & Time',
      endDateLabel: 'End Date & Time',
      cooldownHoursLabel: 'Local Vote Cooldown (Hours)',
      maxVotesLabel: 'Max Daily Votes (Local)',
      eligibilityLabel: 'Eligibility Summary',
      analyticsVisits: 'Total Visits',
      analyticsVotes: 'Total Vote Points',
      analyticsReferrals: 'Referral Clicks',
      analyticsShares: 'Share Actions',
      analyticsTopReferrers: 'Top Referral Performers',
      analyticsByCategory: 'Vote Points by Category',
      adPolicyNote:
        'Unapproved external ad scripts are never auto-injected. Configure Google AdSense or Adsterra slot IDs below; no automatic refresh or forced impressions are permitted.',
      adModeLabels: {
        disabled: 'Hidden',
        preview: 'Reserved Frame',
        adsense: 'Google AdSense',
        adsterra: 'Adsterra',
      },
      adUnitPlaceholder: 'Unit / Zone ID (optional)',
      firebaseGuideTitle: 'Firebase Security Checklist ("votevibelive")',
      firebaseGuideBody:
        'Firestore is connected for real-time entries, votes, referrals, settings, and ad configs. Next steps in Firebase Console: review & publish /firestore.rules, add admin UIDs under /admins/{uid}, configure Storage MIME/size rules, and move vote-limit enforcement to Cloud Functions.',
    },
    ads: {
      label: 'Advertisement',
      placementNames: {
        'ad-top': 'Below Hero Banner',
        'ad-vote-top': 'Vote Spotlight Top Banner',
        'ad-vote-middle': 'Vote Spotlight Native Slot',
        'ad-prize': 'Below Prize Vault',
        'ad-category': 'Below Categories',
        'ad-middle': 'Between Contestant Cards',
        'ad-leaderboard': 'Below Leaderboard',
        'ad-rising': 'Rising Contenders Band',
        'ad-how': 'Below How It Works',
        'ad-bottom': 'Pre-Footer Banner',
        'ad-footer': 'Footer Placement',
      },
      previewCopy: 'Responsive ad slot reserved · Zero overlap with voting or upload controls',
    },
    footer: {
      tagline: 'Global 3D community voting platform designed for transparent share-first competitions.',
      rights: 'VoteVibeLive. All rights reserved.',
      disclaimer:
        'Sample profiles labeled DEMO are fictional illustrations. Official prize awards require eligibility and server-side vote verification.',
      navTitle: 'Explore',
      legalTitle: 'Information',
      adminLink: 'Admin Console',
      rulesLink: 'Rules & Eligibility',
      faqLink: 'FAQ',
      backToTop: 'Back to top',
    },
    toasts: {
      voteSuccess: '+100 Vote Points Added! ({name})',
      voteCooldown: 'Cooldown active for {name}. Share their link to invite more votes.',
      referralTracked: 'Referral link verified for {name}.',
      linkCopied: 'Shareable link copied to clipboard.',
      entryUpdated: 'Entry updated.',
      entryDeleted: 'Entry deleted.',
      photoUpdated: 'Contestant photo replaced.',
      flagCleared: 'Suspicious vote flag cleared.',
      adUpdated: 'Ad placement configuration saved.',
      localReset: 'Local preview data reset.',
      syncFallback: 'Firestore sync unavailable — using local cache until Console rules allow access.',
      photoStorageNote: 'Saved photo with compact fallback (configure Firebase Storage rules for full CDN uploads).',
      demoCleared: 'Cleared {count} DEMO entries.',
    },
  },
  hi: {
    brand: 'VoteVibeLive',
    nav: {
      categories: 'श्रेणियाँ',
      podium: 'पोडियम',
      leaderboard: 'लीडरबोर्ड',
      rules: 'नियम',
      admin: 'एडमिन',
      enterFree: 'भाग लें',
      langToggle: 'English',
      menuOpen: 'मेनू खोलें',
      menuClose: 'मेनू बंद करें',
    },
    hero: {
      kicker: 'ग्लोबल कम्युनिटी वोटिंग चैंपियनशिप',
      headlineLine1: 'दुनिया वोट करती है।',
      headlineLine2: 'एक चैंपियन जीतता है।',
      prizeBanner: '15 दिनों में $100 USD जीतें',
      prizeSubBanner: 'पात्रता और वोट सुरक्षा समीक्षा के बाद सत्यापित विजेता को पुरस्कार भुगतान।',
      subheading:
        'ग्लोबल प्रतियोगिता में शामिल हों। अपनी प्रोफ़ाइल शेयर करें, कम्युनिटी वोट इकट्ठा करें और $100 चैंपियनशिप पुरस्कार के लिए प्रतिस्पर्धा करें।',
      exploreCta: 'वोटिंग देखें',
      enterCta: 'भाग लें',
      countdownTitle: 'चैंपियनशिप काउंटडाउन',
      days: 'दिन',
      hours: 'घंटे',
      minutes: 'मिनट',
      seconds: 'सेकंड',
      eligibilityNote:
        'जहाँ लागू हो वहाँ 18+ या अभिभावक अनुमति आवश्यक। तिथियाँ, नियम और भुगतान शर्तें लागू। कोई खरीदारी आवश्यक नहीं।',
      liveStatsEntries: 'सक्रिय प्रतिभागी',
      liveStatsVotes: 'कुल वोट पॉइंट्स',
      liveStatsCategories: 'श्रेणियाँ',
      liveStatsPrize: 'शीर्ष पुरस्कार',
      sceneHint: '3D ग्लोब घुमाने के लिए पॉइंटर हिलाएँ',
    },
    vault: {
      kicker: 'चैंपियनशिप प्राइज़ वॉल्ट',
      title: '$100 USD जीतें। दुनिया तय करती है।',
      subtitle: 'छह रचनात्मक श्रेणियों में पारदर्शी पुरस्कार शर्तें, स्पष्ट तिथियाँ और कम्युनिटी रैंकिंग।',
      prizeLabel: 'चैंपियनशिप पुरस्कार',
      scheduleLabel: 'प्रतियोगिता अवधि',
      eligibilityLabel: 'प्रवेश शुल्क',
      verificationLabel: 'भुगतान सत्यापन',
      verificationBody:
        'पुरस्कार भुगतान केवल 15 दिनों की अवधि समाप्त होने और पात्रता व निष्पक्षता जांच के बाद किया जाता है। DEMO प्रोफ़ाइल पुरस्कार की पात्र नहीं हैं।',
      termsAction: 'पात्रता नियम पढ़ें',
      coinCaption: 'इंटरएक्टिव 3D चैंपियनशिप मेडलियन',
      cycleEnds: 'चक्र समाप्त होगा',
    },
    categories: {
      kicker: 'लाइव प्रतियोगिता',
      title: 'प्रतिभागी देखें और वोट करें',
      subtitle:
        'सभी श्रेणियों में सक्रिय प्रविष्टियाँ देखें या Open Entry के रूप में कोई भी फ़ोटो तुरंत अपलोड करें।',
      items: {
        all: 'सभी प्रविष्टियाँ',
        'open-entry': 'ओपन एंट्री',
        'cutest-pets': 'सबसे प्यारे पालतू',
        'best-creators': 'सर्वश्रेष्ठ क्रिएटर्स',
        streetwear: 'स्ट्रीटवियर',
        photography: 'फ़ोटोग्राफ़ी',
        gaming: 'गेमिंग',
        talent: 'टैलेंट',
      },
      showingCount: 'दिखा रहे हैं',
      openSlotLabel: 'ओपन एंट्री',
      openSlotTitle: 'भाग लेने के लिए यहाँ क्लिक करें',
      openSlotCta: 'भाग लें',
      demoTag: 'DEMO',
      voteBtn: 'वोट करें',
      shareBtn: 'शेयर',
      votesUnit: 'वोट पॉइंट्स',
      emptyTitle: 'इस फ़िल्टर से कोई प्रतिभागी नहीं मिला',
      emptyBody: 'श्रेणी बदलें या खोज शब्द साफ़ करें।',
      resetFilter: 'सभी श्रेणियाँ दिखाएँ',
      searchPlaceholder: 'नाम या शहर खोजें',
    },
    podium: {
      kicker: 'शीर्ष 3 विजेता पोडियम',
      title: 'ग्लोबल रैंकिंग में आगे',
      subtitle: 'वोट पॉइंट्स के घटते क्रम में लाइव रैंकिंग। हर सत्यापित वोट पर +100 वोट पॉइंट्स जुड़ते हैं।',
      first: 'प्रथम स्थान · गोल्ड',
      second: 'द्वितीय स्थान · सिल्वर',
      third: 'तृतीय स्थान · ब्रॉन्ज़',
      leaderBadge: 'वर्तमान लीडर',
      voteNow: 'वोट कार्ड खोलें',
    },
    rising: {
      kicker: 'उभरते प्रतिभागी',
      title: 'रैंक #4+ प्रतिभागी (पोडियम की दौड़)',
      subtitle: 'वोट पॉइंट्स के अनुसार लाइव क्रमबद्ध। +100 वोट पॉइंट्स देकर उन्हें शीर्ष 3 में पहुँचाएँ।',
      momentumLabel: 'वोट पॉइंट्स',
      referralsLabel: 'रेफ़रल',
      participateCallout: 'भाग लेने के लिए यहाँ क्लिक करें • $100 USD जीतें',
      participateCalloutSub: 'अपना नाम और फ़ोटो अपलोड करके 100 शुरुआती वोट पॉइंट्स के साथ जुड़ें।',
    },
    leaderboard: {
      kicker: 'ग्लोबल लीडरबोर्ड',
      title: 'लाइव रैंकिंग और शेयर पहुँच',
      subtitle: 'डिफ़ॉल्ट रूप से कुल वोट पॉइंट्स के घटते क्रम में। हर सत्यापित वोट = +100 वोट पॉइंट्स।',
      rank: 'रैंक',
      contestant: 'प्रतिभागी',
      category: 'श्रेणी',
      votes: 'वोट पॉइंट्स',
      referrals: 'रेफ़रल',
      action: 'कार्य',
      sortVotes: 'वोट पॉइंट्स के अनुसार',
      sortReferrals: 'रेफ़रल के अनुसार',
      sortRecent: 'बढ़त के अनुसार',
      vote: 'वोट',
      share: 'शेयर',
    },
    how: {
      kicker: 'यह कैसे काम करता है',
      title: 'प्रवेश से चैंपियनशिप तक तीन कदम',
      subtitle: 'बिना अकाउंट बनाए वोट करने वाला शेयर-फ़र्स्ट प्लेटफ़ॉर्म।',
      steps: [
        {
          number: '01',
          title: 'सेकंडों में मुफ़्त प्रवेश करें',
          body: 'अपना नाम, शहर, श्रेणी और फ़ोटो अपलोड करके किसी भी खाली शोकेस स्लॉट को तुरंत प्राप्त करें।',
        },
        {
          number: '02',
          title: 'अपना यूनिक लिंक शेयर करें',
          body: 'हर प्रतिभागी को WhatsApp, Facebook, X और Telegram के लिए एक सीधा लिंक (votevibelive.com/?id=...) मिलता है।',
        },
        {
          number: '03',
          title: 'आगे बढ़ें और $100 USD के लिए खेलें',
          body: 'दर्शक बिना लॉगिन किए सीधे वोट करते हैं। 15 दिनों के बाद सत्यापित विजेता की घोषणा होती है।',
        },
      ],
    },
    rules: {
      kicker: 'नियम और पात्रता',
      title: 'पारदर्शी प्रतियोगिता शर्तें',
      subtitle: 'स्पष्ट तिथियाँ, ईमानदार DEMO लेबलिंग और निष्पक्ष वोटिंग मानक।',
      items: [
        {
          title: 'मुफ़्त प्रवेश और पात्रता',
          body: 'प्रवेश या वोट करने के लिए कोई भुगतान आवश्यक नहीं है। प्रतिभागियों के पास अपनी फ़ोटो के अधिकार होने चाहिए और स्थानीय आयु नियमों का पालन अनिवार्य है।',
        },
        {
          title: 'पुरस्कार और भुगतान सत्यापन',
          body: '15 दिन का चक्र समाप्त होने के बाद सत्यापित पात्र विजेता को $100 USD का पुरस्कार दिया जाता है। DEMO प्रोफ़ाइल वास्तविक पुरस्कार के योग्य नहीं हैं।',
        },
        {
          title: 'निष्पक्ष वोटिंग नीति',
          body: 'नकली वोट, ऑटोमेटेड स्क्रिप्ट या भ्रामक लिंक पूरी तरह वर्जित हैं। संदिग्ध वोट उछाल वाली प्रविष्टियों को एडमिन समीक्षा के लिए रोका जा सकता है।',
        },
        {
          title: 'सामग्री और सुरक्षा मानक',
          body: 'सभी प्रविष्टियाँ सम्मानजनक और कॉपीराइट-मुक्त होनी चाहिए। नियमों का उल्लंघन करने वाली प्रविष्टियाँ एडमिन द्वारा छिपाई या हटाई जा सकती हैं।',
        },
      ],
      backendNoticeTitle: 'Firebase Firestore और सुरक्षा सूचना',
      backendNoticeBody:
        'VoteVibeLive रीयल-टाइम प्रविष्टियों, वोट, रेफ़रल और सेटिंग्स सिंक के लिए Cloud Firestore प्रोजेक्ट "votevibelive" से जुड़ा है (ऑफ़लाइन या नियम अवरोध होने पर localStorage कैश फ़ॉलबैक सक्रिय रहता है)। सार्वजनिक पुरस्कार लॉन्च से पहले Firebase Console में /firestore.rules लागू करें, Firebase Auth UID से एडमिन अधिकार सीमित करें और Cloud Functions द्वारा सर्वर-साइड वोट सीमाएँ सेट करें।',
    },
    faq: {
      kicker: 'सामान्य प्रश्न',
      title: 'अक्सर पूछे जाने वाले प्रश्न',
      items: [
        {
          q: 'क्या वोट देने के लिए अकाउंट बनाना ज़रूरी है?',
          a: 'नहीं। सामान्य दर्शक बिना लॉगिन किए वोट कर सकते हैं और लिंक शेयर कर सकते हैं। केवल एडमिन ही प्रबंधन के लिए लॉगिन करते हैं।',
        },
        {
          q: 'क्या शुरुआती छह प्रतिभागी वास्तविक हैं?',
          a: 'नहीं। Cooper, Chloe, Milo, Sienna, Liam और Ava स्पष्ट रूप से DEMO प्रोफ़ाइल हैं जो प्लेटफ़ॉर्म के अनुभव को दिखाने के लिए जोड़ी गई हैं।',
        },
        {
          q: 'यूनिक शेयरिंग लिंक कैसे काम करते हैं?',
          a: 'हर प्रोफ़ाइल का URL ?id=CONTESTANT_ID होता है। इसे खोलते ही सीधे उस प्रतिभागी का वोट कार्ड खुलता है और रेफ़रल विज़िट दर्ज होती है।',
        },
        {
          q: 'विज्ञापनों को सुरक्षित और साफ़ कैसे रखा गया है?',
          a: 'सभी ग्यारह रिस्पॉन्सिव विज्ञापन स्लॉट स्पष्ट रूप से अलग हैं (प्रत्येक प्रतिभागी वोट पेज पर दो सुरक्षित स्लॉट सहित) और किसी भी वोटिंग या अपलोड बटन को नहीं ढकते। कोई ऑटो-रिफ़्रेश नहीं होता।',
        },
        {
          q: 'क्या मैं English और हिंदी बदल सकता हूँ?',
          a: 'हाँ। हेडर में भाषा बटन से पूरा इंटरफ़ेस English (US) और हिंदी के बीच बदलें। आपकी पसंद अपने आप सेव रहेगी।',
        },
      ],
    },
    votingModal: {
      close: 'मॉडल बंद करें',
      rankPrefix: 'लाइव रैंक',
      demoDisclaimer: 'DEMO प्रोफ़ाइल — यह केवल उदाहरण प्रविष्टि है और वास्तविक पुरस्कार की पात्र नहीं है।',
      castVote: '👑 {name} को वोट दें',
      votedCooldown: '✓ {name} को वोट दिया गया',
      shareSectionTitle: 'शेयर-फ़र्स्ट बूस्ट (WhatsApp और सोशल)',
      shareUrlLabel: 'यूनिक शेयर करने योग्य URL',
      copyLink: 'लिंक कॉपी करें',
      copied: 'कॉपी हो गया',
      whatsapp: 'WhatsApp',
      facebook: 'Facebook',
      twitter: 'X',
      telegram: 'Telegram',
      downloadCard: 'शेयर कार्ड डाउनलोड करें',
      cardSaved: 'शेयर कार्ड सेव हुआ',
      referralsText: 'रेफ़रल',
      sharesText: 'शेयर',
      localLimitNote:
        'वोट ब्राउज़र कूलडाउन जांच के साथ Firebase Firestore में लाइव सिंक होते हैं। वास्तविक प्रतियोगिता के लिए सर्वर-साइड जांच आवश्यक है।',
      shareMessageTemplate:
        'VoteVibeLive ({category}) में {name} ({city}) को वोट दें! $100 USD चैंपियनशिप लीडरबोर्ड में आगे बढ़ने में मदद करें:',
    },
    spotlight: {
      kicker: 'आधिकारिक शेयर करने योग्य वोट पेज',
      verifiedVoteBtn: '👑 {name} को वोट दें',
      verifyingLabel: 'वास्तविक मानव वोट सत्यापित किया जा रहा है...',
      verifyingSub: 'इस जांच के बाद Firebase Firestore में +100 वोट पॉइंट्स जोड़े जाएँगे।',
      verifiedDoneBtn: '✓ {name} को वोट दिया गया',
      viewPodiumBtn: 'अपडेटेड 3D पोडियम देखें',
      backToAllBtn: 'सभी प्रतिभागियों पर वापस जाएँ',
      voteOthersBtn: '🔥 अन्य को वोट दें',
      shareHeadline: 'यह वोट लिंक शेयर करें',
      pointsAddedBurst: '+100 वोट पॉइंट्स जोड़े गए!',
      deviceAlreadyVerified: '🛡️ इस डिवाइस से वोट पहले ही सत्यापित हो चुका है',
    },
    uploadModal: {
      kicker: 'ओपन एंट्री · मुफ़्त',
      title: 'सेकंडों में भाग लें',
      subtitle: 'अपना नाम लिखें और कोई भी फ़ोटो अपलोड करें — कोई श्रेणी प्रतिबंध नहीं।',
      nameLabel: 'आपका नाम',
      namePlaceholder: 'जैसे आरव या लूना',
      cityLabel: 'शहर (वैकल्पिक)',
      cityPlaceholder: 'जैसे मुंबई, भारत या Austin, TX',
      categoryLabel: 'श्रेणी',
      bioLabel: 'संक्षिप्त विवरण (वैकल्पिक)',
      bioPlaceholder: 'दर्शकों को बताएँ कि आपकी प्रविष्टि क्यों खास है।',
      photoLabel: 'फ़ोटो अपलोड करें',
      photoHint: 'PNG, JPG, या WebP · कोई भी फ़ोटो चुनने के लिए नीचे बॉक्स पर क्लिक करें।',
      choosePhoto: 'फ़ोटो चुनें',
      removePhoto: 'फ़ोटो हटाएँ',
      submit: 'भाग लें',
      cancel: 'रद्द करें',
      validationName: 'कृपया 2 से 40 अक्षरों के बीच नाम दर्ज करें।',
      validationCity: 'कृपया 2 से 45 अक्षरों के बीच शहर दर्ज करें।',
      validationBio: 'कृपया 10 से 180 अक्षरों का संक्षिप्त विवरण लिखें।',
      validationPhotoRequired: 'भाग लेने के लिए कृपया एक फ़ोटो अपलोड करें।',
      validationPhotoSize: 'फ़ोटो फ़ाइल बहुत बड़ी है। 6 MB से छोटी छवि चुनें।',
      dropzoneTitle: 'कोई भी फ़ोटो अपलोड करने के लिए क्लिक करें',
      dropzoneSubtitle: 'PNG, JPG, या WebP · तुरंत प्रीव्यू',
      localPreviewNote:
        'प्रविष्टियाँ और फ़ोटो Open Entry के रूप में रीयल-टाइम में Firebase Firestore ("votevibelive") में सेव होती हैं।',
      successToast: 'आप 100 शुरुआती वोट पॉइंट्स के साथ लाइव हैं! वोट बढ़ाने के लिए लिंक शेयर करें।',
    },
    admin: {
      title: 'एडमिन कंसोल',
      subtitle: 'प्रविष्टियाँ प्रबंधित करें, वोट समीक्षा करें, पुरस्कार तिथियाँ बदलें और सभी 11 विज्ञापन स्लॉट नियंत्रित करें।',
      close: 'एडमिन बंद करें',
      lock: 'कंसोल लॉक करें',
      previewBanner:
        'रीयल-टाइम सिंक के लिए Firebase Firestore ("votevibelive") से जुड़ा है। यह कंसोल अभी लोकल SHA-256 पासकोड उपयोग करता है; सार्वजनिक लॉन्च से पहले Firebase Console में Firebase Auth एडमिन UID और /firestore.rules लागू करें।',
      setupTitle: 'पहली बार एडमिन सेटअप',
      setupBody: 'इस ब्राउज़र में अभी कोई एडमिन पासकोड नहीं है। कंसोल खोलने के लिए नया पासकोड (कम से कम 6 अक्षर) बनाएँ।',
      setupPlaceholder: 'पासकोड बनाएँ (6+ अक्षर)',
      setupConfirmPlaceholder: 'पासकोड की पुष्टि करें',
      setupSubmit: 'पासकोड सेट करें और खोलें',
      unlockTitle: 'एडमिन सत्यापन',
      unlockBody: 'प्रबंधन और प्रतियोगिता नियंत्रण खोलने के लिए अपना लोकल एडमिन पासकोड दर्ज करें।',
      unlockPlaceholder: 'पासकोड दर्ज करें',
      unlockSubmit: 'कंसोल खोलें',
      wrongPasscode: 'पासकोड गलत है। कृपया पुनः प्रयास करें।',
      shortPasscode: 'पासकोड कम से कम 6 अक्षरों का होना चाहिए।',
      mismatchPasscode: 'दोनों पासकोड मेल नहीं खाते।',
      tabs: {
        entries: 'प्रविष्टियाँ',
        integrity: 'वोट समीक्षा',
        settings: 'प्रतियोगिता',
        analytics: 'रेफ़रल और विश्लेषण',
        ads: 'विज्ञापन स्लॉट',
      },
      actions: {
        approve: 'स्वीकृत करें',
        reject: 'अस्वीकार करें',
        hide: 'छिपाएँ',
        restore: 'वापस लाएँ',
        edit: 'संपादित करें',
        delete: 'हटाएँ',
        replacePhoto: 'फ़ोटो बदलें',
        addContestant: 'प्रविष्टि जोड़ें',
        saveChanges: 'बदलाव सहेजें',
        cancel: 'रद्द करें',
        clearFlag: 'फ़्लैग हटाएँ',
        resetVotes: 'वोट रीसेट करें',
        clearAllDemo: 'सभी DEMO प्रविष्टियाँ हटाएँ',
      },
      demoAutoHiddenNote:
        '3+ वास्तविक उपयोगकर्ता फ़ोटो लाइव हैं — DEMO प्रविष्टियाँ सार्वजनिक व्यू से स्वतः छिपा दी गई हैं।',
      noDemoRemaining: 'कोई DEMO प्रविष्टि शेष नहीं है।',
      status: {
        approved: 'स्वीकृत',
        pending: 'लंबित',
        rejected: 'अस्वीकृत',
        hidden: 'छिपी हुई',
      },
      integrityEmpty: 'वर्तमान सत्र में कोई संदिग्ध वोट गतिविधि फ़्लैग नहीं है।',
      integrityFlaggedHeading: 'फ़्लैग की गई तेज़ वोट गतिविधि',
      settingsSaved: 'प्रतियोगिता सेटिंग्स सेव हो गईं।',
      prizeAmountLabel: 'पुरस्कार राशि (USD)',
      seasonLabel: 'चक्र नाम',
      startDateLabel: 'प्रारंभ तिथि और समय',
      endDateLabel: 'समाप्ति तिथि और समय',
      cooldownHoursLabel: 'लोकल वोट कूलडाउन (घंटे)',
      maxVotesLabel: 'अधिकतम दैनिक वोट (लोकल)',
      eligibilityLabel: 'पात्रता सारांश',
      analyticsVisits: 'कुल विज़िट',
      analyticsVotes: 'कुल वोट पॉइंट्स',
      analyticsReferrals: 'रेफ़रल क्लिक',
      analyticsShares: 'शेयर एक्शन',
      analyticsTopReferrers: 'शीर्ष रेफ़रल प्रदर्शन',
      analyticsByCategory: 'श्रेणी अनुसार वोट पॉइंट्स',
      adPolicyNote:
        'बिना अनुमति वाली बाहरी विज्ञापन स्क्रिप्ट ऑटो-लोड नहीं होती हैं। नीचे AdSense या Adsterra आईडी सेट करें; कोई ऑटो-रिफ़्रेश या ज़बरदस्ती इम्प्रेशन नहीं।',
      adModeLabels: {
        disabled: 'बंद',
        preview: 'रिज़र्व फ्रेम',
        adsense: 'Google AdSense',
        adsterra: 'Adsterra',
      },
      adUnitPlaceholder: 'यूनिट / ज़ोन ID (वैकल्पिक)',
      firebaseGuideTitle: 'Firebase सुरक्षा चेकलिस्ट ("votevibelive")',
      firebaseGuideBody:
        'प्रविष्टियाँ, वोट, रेफ़रल, सेटिंग्स और विज्ञापन कॉन्फ़िग Firestore से जुड़े हैं। अगले कदम: Firebase Console में /firestore.rules प्रकाशित करें, /admins/{uid} जोड़ें, Storage नियम सेट करें और वोट सीमाएँ Cloud Functions में ले जाएँ।',
    },
    ads: {
      label: 'विज्ञापन',
      placementNames: {
        'ad-top': 'हीरो के नीचे बैनर',
        'ad-vote-top': 'वोट स्पॉटलाइट शीर्ष बैनर',
        'ad-vote-middle': 'वोट स्पॉटलाइट नेटिव स्लॉट',
        'ad-prize': 'प्राइज़ वॉल्ट के नीचे',
        'ad-category': 'श्रेणियों के नीचे',
        'ad-middle': 'प्रतिभागी कार्ड के बीच',
        'ad-leaderboard': 'लीडरबोर्ड के नीचे',
        'ad-rising': 'उभरते प्रतिभागी बैंड',
        'ad-how': 'यह कैसे काम करता है के नीचे',
        'ad-bottom': 'फ़ुटर से पहले बैनर',
        'ad-footer': 'फ़ुटर स्थान',
      },
      previewCopy: 'रिस्पॉन्सिव विज्ञापन स्लॉट · वोटिंग और अपलोड बटन से पूरी तरह अलग',
    },
    footer: {
      tagline: 'पारदर्शी शेयर-फ़र्स्ट प्रतियोगिताओं के लिए 3D ग्लोबल कम्युनिटी वोटिंग प्लेटफ़ॉर्म।',
      rights: 'VoteVibeLive. सर्वाधिकार सुरक्षित।',
      disclaimer:
        'DEMO लेबल वाली प्रोफ़ाइल केवल काल्पनिक उदाहरण हैं। वास्तविक पुरस्कार भुगतान के लिए पात्रता और सर्वर सत्यापन अनिवार्य है।',
      navTitle: 'देखें',
      legalTitle: 'जानकारी',
      adminLink: 'एडमिन कंसोल',
      rulesLink: 'नियम और पात्रता',
      faqLink: 'सामान्य प्रश्न',
      backToTop: 'ऊपर जाएँ',
    },
    toasts: {
      voteSuccess: '+100 वोट पॉइंट्स जोड़े गए! ({name})',
      voteCooldown: '{name} के लिए कूलडाउन सक्रिय है। अधिक वोट के लिए उनका लिंक शेयर करें।',
      referralTracked: '{name} के लिए रेफ़रल लिंक सत्यापित हुआ।',
      linkCopied: 'शेयर करने योग्य लिंक कॉपी हो गया।',
      entryUpdated: 'प्रविष्टि अपडेट हो गई।',
      entryDeleted: 'प्रविष्टि हटा दी गई।',
      photoUpdated: 'प्रतिभागी फ़ोटो बदल दी गई।',
      flagCleared: 'संदिग्ध वोट फ़्लैग हटा दिया गया।',
      adUpdated: 'विज्ञापन स्लॉट सेटिंग सेव हो गई।',
      localReset: 'लोकल प्रीव्यू डेटा रीसेट हुआ।',
      syncFallback: 'Firestore सिंक उपलब्ध नहीं — Console नियम मिलने तक लोकल कैश सक्रिय है।',
      photoStorageNote: 'फ़ोटो कॉम्पैक्ट फ़ॉलबैक में सेव हुई (CDN अपलोड के लिए Storage नियम सेट करें)।',
      demoCleared: '{count} DEMO प्रविष्टियाँ हटा दी गईं।',
    },
  },
};
