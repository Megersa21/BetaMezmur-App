export type InterfaceLanguage = 'en' | 'am' | 'om';

export const translations = {
  en: {
    // General
    dashboard: 'Dashboard',
    categories: 'Categories',
    manageHymns: 'Manage Hymns',
    approvalRequests: 'Approval Requests',
    userManagement: 'User Management',
    languageManagement: 'Language Management',
    archivedHymns: 'Archived Hymns',
    auditLogs: 'Audit Logs',
    notifications: 'Notifications',
    settings: 'Settings',
    workspace: 'WORKSPACE',
    adminPanel: 'ADMIN PANEL',
    previewRole: 'Preview role',
    assignedLanguage: 'Assigned language',
    cancel: 'Cancel',
    save: 'Save',
    edit: 'Edit',
    delete: 'Delete',
    search: 'Search',
    actions: 'Actions',
    status: 'Status',
    language: 'Language',
    category: 'Category',
    source: 'Source',
    currentSessionData: 'Current session data',
    noHymnsFound: 'No hymns found.',
    plannedFeature: 'Planned feature — not connected to the backend yet',

    // Roles
    superAdmin: 'Super Admin',
    languageAdmin: 'Language Admin',
    minorAdmin: 'Minor Admin',
    fullApplicationControl: 'Full application control',
    languageContentManager: 'Language content manager',
    hymnContributor: 'Hymn contributor',

    // Dashboard
    welcomeBack: 'Welcome back',
    contentManagement: 'BETAMEZMUR CONTENT MANAGEMENT',
    overseeContent:
      'Oversee hymn content, administrators, and publishing activity.',
    manageLanguageContent:
      'Manage {language} hymn content and keep the collection updated.',
    totalCategories: 'Total Categories',
    totalHymns: 'Total Hymns',
    publishedHymns: 'Published Hymns',
    pendingApproval: 'Pending Approval',
    draftHymns: 'Draft Hymns',
    myDrafts: 'My Drafts',
    myContributions: 'My Contributions',
    languageOverview: 'Language overview',
    collectionByLanguage: 'Hymn collection by language',
    hymns: 'hymns',
    quickActions: 'Quick actions',
    commonTasks: 'Common administration tasks',
    manageCategories: 'Manage categories',
    manageAdministrators: 'Manage administrators',
    submissionReminder: 'Submission reminder',
    submissionReminderText:
      'Your submitted hymns and updates must be reviewed by a Super Admin before they are published.',
    recentContributions: 'My recent contributions',
    recentlyAddedHymns: 'Recently added hymns',
    trackSubmissions: 'Track your hymn submissions.',
    reviewRecentContent: 'Review recent hymn content.',

    // Tables
    hymnTitle: 'Hymn title',
    noResults: 'No results found.',
    viewOnly: 'View only',
    proposedUpdate: 'Proposed update',

    // Categories
    hymnCategories: 'Hymn Categories',
    organizeCategories: 'Organize hymns into their appropriate categories.',
    addCategory: 'Add Category',
    newCategoryInformation: 'New Category Information',
    enterCategoryNames: 'Enter the category names in both supported languages.',
    categoryNameOromo: 'Category name — Afaan Oromoo',
    categoryNameAmharic: 'Category name — Amharic',
    generatedImagePath: 'Automatically generated category image path',
    enterOromoName: 'Enter an Afaan Oromoo name to generate the image path',
    categoryImageHint:
      'Add the corresponding image file to the Flutter assets folder later.',
    enterBothCategoryNames: 'Please enter both Afaan Oromoo and Amharic names.',
    saveCategory: 'Save Category',

    // Hymn management
    addNewHymn: 'Add New Hymn',
    hymnCollection: 'Hymn Collection',
    hymnInformation: 'Hymn Information',
    editHymnInformation: 'Edit Hymn Information',
    addHymnDescription: 'Add hymn content to the collection.',
    editHymnDescription: 'Update the hymn information and save your changes.',
    publishedEditDescription:
      'Your changes will be submitted for approval. The published hymn will remain unchanged until approval.',
    minorAdminDescription:
      'Save your work as a draft or submit it for approval.',
    manageBothLanguages: 'Manage hymns in both supported languages.',
    manageLanguageHymns: 'Manage {language} hymns.',
    hymnTitleRequired: 'Hymn title *',
    enterHymnTitle: 'Enter the hymn title',
    selectCategory: 'Category *',
    hymnLyrics: 'Hymn lyrics *',
    lyricsInstruction:
      "Write in Amharic (Ge'ez) or Afaan Oromoo (Qubee). Use the toolbar to format your lyrics.",
    lyricsPlaceholder: 'Start writing the hymn lyrics...',
    copyrightInformation: 'Source / Copyright information',
    sourcePlaceholder: 'Enter the source or copyright permission details',
    permissionConfirmation:
      'I confirm that I have the right or permission to submit and publish this hymn.',
    enterHymnTitleError: 'Please enter the hymn title.',
    selectCategoryError: 'Please select a category.',
    enterLyricsError: 'Please enter the hymn lyrics.',
    copyrightRequired:
      'A source and copyright permission confirmation are required before submission or publishing.',
    saveDraft: 'Save Draft',
    submitForApproval: 'Submit for Approval',
    submitChangesForApproval: 'Submit Changes for Approval',
    saveChanges: 'Save Changes',
    publishHymn: 'Publish Hymn',

    // Status
    draft: 'Draft',
    pending: 'Pending Approval',
    published: 'Published',

    // Approvals
    pendingSubmissions: 'Pending Hymn Submissions',
    reviewSubmissions:
      'Review new hymns and proposed changes from Minor Admins.',
    noPendingSubmissions: 'There are no pending hymn submissions.',
    submittedBy: 'Submitted by',
    notProvided: 'Not provided',
    proposedChange: 'Proposed update:',
    originalRemainsPublished:
      'This request changes an existing published hymn. The original remains published until approval.',
    reject: 'Reject',
    approvePublish: 'Approve & Publish',

    // Placeholder pages
    reviewSubmissionsDescription:
      'Review hymn submissions and changes from Minor Admins.',
    userManagementDescription:
      'Create administrator accounts, assign roles, and manage access.',
    archivedHymnsDescription: 'View and restore archived hymns.',
    auditLogsDescription:
      'Review important administrative actions and security events.',
    notificationsDescription:
      'View dashboard notifications and important updates.',
    settingsDescription: 'Manage your administrator account preferences.',
    featureComingLater: 'This section will be implemented in a later step.',
    accountInformation: 'Account Information',
    loggedInAs: 'Logged in as',
    interfaceLanguage: 'Interface Language',
    interfaceLanguageDescription:
      'Controls the language used throughout the administration panel.',
    theme: 'Theme',
    light: 'Light',
    dark: 'Dark',
    notificationPreferences: 'Notification Preferences',
    notificationPreferencesDescription:
      'Choose which notifications you wish to receive.',
    emailNotificationsDescription:
      'Email notifications for hymn submission reviews and approvals',
    pushNotificationsDescription:
      'In-app push notifications for content changes',
    loadingSettings: 'Loading your settings from the server...',
    settingsLoadError: 'Failed to load settings from server.',
    settingsSaveError: 'Failed to save settings.',
    settingsSaved: 'Settings successfully saved to the server.',
    lastSaved: 'Last saved',
    saving: 'Saving...',
    saveSettings: 'Save Settings',
    oneUnreadNotification: 'You have 1 unread notification.',
    multipleUnreadNotifications: 'You have {count} unread notifications.',
    noUnreadNotificationsSummary:
      'You are all caught up! No unread notifications.',
    showAllNotifications: 'Show All',
    showUnreadOnly: 'Show Unread Only',
    markAllAsRead: 'Mark All as Read',
    loadingNotifications: 'Loading notifications from server...',
    noUnreadNotifications: 'No unread notifications.',
    noNotificationsFound: 'No notifications found.',
    newNotification: 'New',
    markAsRead: 'Mark as Read',
    notificationsLoadError: 'Unable to load notifications from the server.',
    markNotificationReadError: 'Failed to mark notification as read.',
    markAllNotificationsReadError: 'Failed to mark all notifications as read.',
    duplicateLyricsError:
      'These lyrics already exist in the selected language.',
  },

  am: {
    // General
    dashboard: 'ዳሽቦርድ',
    categories: 'ምድቦች',
    manageHymns: 'መዝሙሮችን አስተዳድር',
    approvalRequests: 'የማጽደቅ ጥያቄዎች',
    userManagement: 'የተጠቃሚዎች አስተዳደር',
    languageManagement: 'የቋንቋ አስተዳደር',
    archivedHymns: 'የተመዘገቡ መዝሙሮች',
    auditLogs: 'የእንቅስቃሴ መዝገቦች',
    notifications: 'ማሳወቂያዎች',
    settings: 'ቅንብሮች',
    workspace: 'የሥራ ቦታ',
    adminPanel: 'የአስተዳዳሪ ፓነል',
    previewRole: 'የአስተዳዳሪ ሚና',
    assignedLanguage: 'የተመደበ ቋንቋ',
    cancel: 'ሰርዝ',
    save: 'አስቀምጥ',
    edit: 'አስተካክል',
    delete: 'ሰርዝ',
    search: 'ፈልግ',
    actions: 'ድርጊቶች',
    status: 'ሁኔታ',
    language: 'ቋንቋ',
    category: 'ምድብ',
    source: 'ምንጭ',
    currentSessionData: 'የአሁኑ ክፍለ ጊዜ መረጃ',
    noHymnsFound: 'ምንም መዝሙር አልተገኘም።',
    plannedFeature: 'ይህ ባህሪ ገና ከባክኤንድ ጋር አልተገናኘም።',

    // Roles
    superAdmin: 'ዋና አስተዳዳሪ',
    languageAdmin: 'የቋንቋ አስተዳዳሪ',
    minorAdmin: 'ንዑስ አስተዳዳሪ',
    fullApplicationControl: 'ሙሉ የመተግበሪያ ቁጥጥር',
    languageContentManager: 'የቋንቋ ይዘት አስተዳዳሪ',
    hymnContributor: 'የመዝሙር አበርካች',

    // Dashboard
    welcomeBack: 'እንኳን በደህና ተመለሱ',
    contentManagement: 'ቤተ መዝሙር የይዘት አስተዳደር',
    overseeContent: 'የመዝሙር ይዘቶችን፣ አስተዳዳሪዎችን እና የህትመት ሂደቶችን ይቆጣጠሩ።',
    manageLanguageContent: '{language} የመዝሙር ይዘቶችን ያስተዳድሩ።',
    totalCategories: 'ጠቅላላ ምድቦች',
    totalHymns: 'ጠቅላላ መዝሙሮች',
    publishedHymns: 'የታተሙ መዝሙሮች',
    pendingApproval: 'ማጽደቅ የሚጠብቁ',
    draftHymns: 'ረቂቅ መዝሙሮች',
    myDrafts: 'የእኔ ረቂቆች',
    myContributions: 'የእኔ አስተዋጽኦዎች',
    languageOverview: 'የቋንቋዎች አጠቃላይ እይታ',
    collectionByLanguage: 'በቋንቋ የተከፋፈሉ መዝሙሮች',
    hymns: 'መዝሙሮች',
    quickActions: 'ፈጣን እርምጃዎች',
    commonTasks: 'የተለመዱ የአስተዳደር ሥራዎች',
    manageCategories: 'ምድቦችን አስተዳድር',
    manageAdministrators: 'አስተዳዳሪዎችን አስተዳድር',
    submissionReminder: 'የማስገቢያ ማስታወሻ',
    submissionReminderText: 'ያስገቧቸው መዝሙሮች ከመታተማቸው በፊት በዋና አስተዳዳሪ መገምገም አለባቸው።',
    recentContributions: 'የእኔ የቅርብ ጊዜ አስተዋጽኦዎች',
    recentlyAddedHymns: 'በቅርቡ የተጨመሩ መዝሙሮች',
    trackSubmissions: 'የመዝሙር ማስገቢያዎችዎን ይከታተሉ።',
    reviewRecentContent: 'የቅርብ ጊዜ የመዝሙር ይዘቶችን ይመልከቱ።',

    // Tables
    hymnTitle: 'የመዝሙር ርዕስ',
    noResults: 'ምንም ውጤት አልተገኘም።',
    viewOnly: 'ለማየት ብቻ',
    proposedUpdate: 'የቀረበ ለውጥ',

    // Categories
    hymnCategories: 'የመዝሙር ምድቦች',
    organizeCategories: 'መዝሙሮችን በተገቢው ምድብ ያደራጁ።',
    addCategory: 'ምድብ ጨምር',
    newCategoryInformation: 'አዲስ ምድብ መረጃ',
    enterCategoryNames: 'የምድቡን ስሞች በሁለቱም ቋንቋዎች ያስገቡ።',
    categoryNameOromo: 'የምድብ ስም — ኦሮምኛ',
    categoryNameAmharic: 'የምድብ ስም — አማርኛ',
    generatedImagePath: 'በራስ-ሰር የተፈጠረ የምስል መንገድ',
    enterOromoName: 'የምስል መንገዱን ለመፍጠር የኦሮምኛ ስም ያስገቡ',
    categoryImageHint: 'ተዛማጁን የምስል ፋይል በኋላ ወደ Flutter assets ያክሉ።',
    enterBothCategoryNames: 'እባክዎ የኦሮምኛ እና የአማርኛ ስሞችን ያስገቡ።',
    saveCategory: 'ምድብ አስቀምጥ',

    // Hymn management
    addNewHymn: 'አዲስ መዝሙር ጨምር',
    hymnCollection: 'የመዝሙር ስብስብ',
    hymnInformation: 'የመዝሙር መረጃ',
    editHymnInformation: 'የመዝሙር መረጃ አስተካክል',
    addHymnDescription: 'የመዝሙር ይዘትን ወደ ስብስቡ ያክሉ።',
    editHymnDescription: 'የመዝሙሩን መረጃ አስተካክለው ያስቀምጡ።',
    publishedEditDescription:
      'ለውጦችዎ ለማጽደቅ ይቀርባሉ። እስኪጸድቁ ድረስ የታተመው መዝሙር አይቀየርም።',
    minorAdminDescription: 'ሥራዎን እንደ ረቂቅ ያስቀምጡ ወይም ለማጽደቅ ያቅርቡ።',
    manageBothLanguages: 'በሁለቱም የተደገፉ ቋንቋዎች ያሉ መዝሙሮችን ያስተዳድሩ።',
    manageLanguageHymns: 'የ{language} መዝሙሮችን ያስተዳድሩ።',
    hymnTitleRequired: 'የመዝሙር ርዕስ *',
    enterHymnTitle: 'የመዝሙሩን ርዕስ ያስገቡ',
    selectCategory: 'ምድብ *',
    hymnLyrics: 'የመዝሙር ግጥም *',
    lyricsInstruction:
      'በአማርኛ (ግዕዝ) ወይም በኦሮምኛ (Qubee) ይጻፉ። ግጥሙን ለማስተካከል የመሳሪያ አሞሌውን ይጠቀሙ።',
    lyricsPlaceholder: 'የመዝሙሩን ግጥም እዚህ ይጻፉ...',
    copyrightInformation: 'ምንጭ / የቅጂ መብት መረጃ',
    sourcePlaceholder: 'የመዝሙሩን ምንጭ ወይም የቅጂ መብት ፈቃድ መረጃ ያስገቡ',
    permissionConfirmation: 'ይህን መዝሙር ለማስገባትና ለማተም መብት ወይም ፈቃድ እንዳለኝ አረጋግጣለሁ።',
    enterHymnTitleError: 'እባክዎ የመዝሙሩን ርዕስ ያስገቡ።',
    selectCategoryError: 'እባክዎ ምድብ ይምረጡ።',
    enterLyricsError: 'እባክዎ የመዝሙሩን ግጥም ያስገቡ።',
    copyrightRequired: 'ከማስገባት ወይም ከማተም በፊት ምንጭና የቅጂ መብት ፈቃድ ማረጋገጫ ያስፈልጋል።',
    saveDraft: 'ረቂቅ አስቀምጥ',
    submitForApproval: 'ለማጽደቅ አቅርብ',
    submitChangesForApproval: 'ለውጦችን ለማጽደቅ አቅርብ',
    saveChanges: 'ለውጦችን አስቀምጥ',
    publishHymn: 'መዝሙሩን አትም',

    // Status
    draft: 'ረቂቅ',
    pending: 'ማጽደቅ የሚጠብቅ',
    published: 'የታተመ',

    // Approvals
    pendingSubmissions: 'ማጽደቅ የሚጠብቁ መዝሙሮች',
    reviewSubmissions: 'ከንዑስ አስተዳዳሪዎች የቀረቡ አዳዲስ መዝሙሮችንና ለውጦችን ይገምግሙ።',
    noPendingSubmissions: 'ማጽደቅ የሚጠብቅ መዝሙር የለም።',
    submittedBy: 'ያቀረበው',
    notProvided: 'አልቀረበም',
    proposedChange: 'የቀረበ ለውጥ፦',
    originalRemainsPublished:
      'ይህ ጥያቄ በታተመ መዝሙር ላይ ለውጥ ያቀርባል። እስኪጸድቅ ድረስ ዋናው መዝሙር እንደታተመ ይቆያል።',
    reject: 'ውድቅ አድርግ',
    approvePublish: 'አጽድቅ እና አትም',

    // Placeholder pages
    reviewSubmissionsDescription: 'ከንዑስ አስተዳዳሪዎች የቀረቡ መዝሙሮችንና ለውጦችን ይገምግሙ።',
    userManagementDescription:
      'የአስተዳዳሪ መለያዎችን ይፍጠሩ፣ ሚናዎችን ይመድቡ እና ፈቃዶችን ያስተዳድሩ።',
    archivedHymnsDescription: 'የተመዘገቡ መዝሙሮችን ይመልከቱ እና መልሰው ያንቁ።',
    auditLogsDescription: 'አስፈላጊ የአስተዳደር እንቅስቃሴዎችንና የደህንነት ክስተቶችን ይመልከቱ።',
    notificationsDescription: 'የዳሽቦርድ ማሳወቂያዎችንና አስፈላጊ ዝመናዎችን ይመልከቱ።',
    settingsDescription: 'የአስተዳዳሪ መለያዎን ቅንብሮች ያስተዳድሩ።',
    featureComingLater: 'ይህ ክፍል በቀጣይ ደረጃ ይተገበራል።',
    accountInformation: 'የመለያ መረጃ',
    loggedInAs: 'ገብተዋል፦',
    interfaceLanguage: 'የበይነገጽ ቋንቋ',
    interfaceLanguageDescription: 'በአስተዳደር ፓነሉ ውስጥ የሚጠቀመውን ቋንቋ ይቆጣጠራል።',
    theme: 'ገጽታ',
    light: 'ብርሃን',
    dark: 'ጨለማ',
    notificationPreferences: 'የማሳወቂያ ምርጫዎች',
    notificationPreferencesDescription: 'መቀበል የሚፈልጉትን ማሳወቂያዎች ይምረጡ።',
    emailNotificationsDescription: 'የመዝሙር ማቅረቢያ ግምገማዎችና ማጽደቆች የኢሜይል ማሳወቂያዎች',
    pushNotificationsDescription: 'ስለ ይዘት ለውጦች የመተግበሪያ ውስጥ ማሳወቂያዎች',
    loadingSettings: 'ቅንብሮችዎ ከሰርቨሩ እየተጫኑ ነው...',
    settingsLoadError: 'ቅንብሮችን ከሰርቨሩ መጫን አልተቻለም።',
    settingsSaveError: 'ቅንብሮችን ማስቀመጥ አልተቻለም።',
    settingsSaved: 'ቅንብሮች በተሳካ ሁኔታ በሰርቨሩ ላይ ተቀምጠዋል።',
    lastSaved: 'ለመጨረሻ ጊዜ የተቀመጠው',
    saving: 'በማስቀመጥ ላይ...',
    saveSettings: 'ቅንብሮችን አስቀምጥ',
    oneUnreadNotification: '1 ያልተነበበ ማሳወቂያ አለዎት።',
    multipleUnreadNotifications: '{count} ያልተነበቡ ማሳወቂያዎች አሉዎት።',
    noUnreadNotificationsSummary: 'ሁሉንም ማሳወቂያዎች አንብበዋል። ያልተነበበ ማሳወቂያ የለም።',
    showAllNotifications: 'ሁሉንም አሳይ',
    showUnreadOnly: 'ያልተነበቡትን ብቻ አሳይ',
    markAllAsRead: 'ሁሉንም እንደተነበቡ ምልክት አድርግ',
    loadingNotifications: 'ማሳወቂያዎች ከሰርቨሩ እየተጫኑ ነው...',
    noUnreadNotifications: 'ያልተነበቡ ማሳወቂያዎች የሉም።',
    noNotificationsFound: 'ምንም ማሳወቂያ አልተገኘም።',
    newNotification: 'አዲስ',
    markAsRead: 'እንደተነበበ ምልክት አድርግ',
    notificationsLoadError: 'ማሳወቂያዎችን ከሰርቨሩ መጫን አልተቻለም።',
    markNotificationReadError: 'ማሳወቂያውን እንደተነበበ ማድረግ አልተቻለም።',
    markAllNotificationsReadError: 'ሁሉንም ማሳወቂያዎች እንደተነበቡ ማድረግ አልተቻለም።',
    duplicateLyricsError: 'እነዚህ ግጥሞች በተመረጠው ቋንቋ አስቀድመው አሉ።',
  },

  om: {
    // General
    dashboard: 'Daashboordii',
    categories: 'Ramaddiiwwan',
    manageHymns: 'Faarfannoota Bulchi',
    approvalRequests: 'Gaaffiiwwan Mirkaneessaa',
    userManagement: 'Bulchiinsa Fayyadamtootaa',
    languageManagement: 'Bulchiinsa Afaanotaa',
    archivedHymns: 'Faarfannoota Kuufaman',
    auditLogs: 'Galmee Sochii',
    notifications: 'Beeksisawwan',
    settings: "Qindaa'ina",
    workspace: 'IDDOO HOJII',
    adminPanel: 'PANEELII BULCHAA',
    previewRole: 'Gahee ilaali',
    assignedLanguage: 'Afaan ramadame',
    cancel: 'Haqi',
    save: "Olkaa'i",
    edit: 'Gulaali',
    delete: 'Haqi',
    search: 'Barbaadi',
    actions: 'Gochaawwan',
    status: 'Haala',
    language: 'Afaan',
    category: 'Ramaddii',
    source: 'Madda',
    currentSessionData: 'Odeeffannoo yeroo ammaa',
    noHymnsFound: 'Faarfannoon hin argamne.',
    plannedFeature: 'Ammaaf baak-endii wajjin hin walqabanne.',

    // Roles
    superAdmin: 'Bulchaa Olaanaa',
    languageAdmin: 'Bulchaa Afaanii',
    minorAdmin: 'Bulchaa Gargaaraa',
    fullApplicationControl: 'To’annoo guutuu appilikeeshinii',
    languageContentManager: 'Bulchaa qabiyyee afaanii',
    hymnContributor: 'Gumaachaa faarfannaa',

    // Dashboard
    welcomeBack: 'Baga nagaan deebitan',
    contentManagement: 'BETAMEZMUR BULCHIINSA QABIYYEE',
    overseeContent:
      'Qabiyyee faarfannaa, bulchitoota fi hojii maxxansaa to’adhu.',
    manageLanguageContent: 'Qabiyyee faarfannaa {language} bulchi.',
    totalCategories: 'Ramaddiiwwan Waliigalaa',
    totalHymns: 'Faarfannoota Waliigalaa',
    publishedHymns: 'Faarfannoota Maxxanfaman',
    pendingApproval: 'Mirkaneessa Eegaa Jiran',
    draftHymns: 'Faarfannoota Wixinee',
    myDrafts: 'Wixineewwan Koo',
    myContributions: 'Gumaacha Koo',
    languageOverview: 'Cuunfaa Afaanotaa',
    collectionByLanguage: 'Walitti qabama faarfannaa afaaniin',
    hymns: 'faarfannoota',
    quickActions: 'Gochaawwan Ariifachiisaa',
    commonTasks: 'Hojiiwwan bulchiinsaa idilee',
    manageCategories: 'Ramaddiiwwan bulchi',
    manageAdministrators: 'Bulchitoota bulchi',
    submissionReminder: 'Yaadachiisa Galchuu',
    submissionReminderText:
      'Faarfannoon ati galchite maxxanfamuu dura Bulchaa Olaanaatiin ilaalamuu qaba.',
    recentContributions: 'Gumaacha Koo Dhiheenya',
    recentlyAddedHymns: 'Faarfannoota Dhiheenya Dabalaman',
    trackSubmissions: 'Galchaa faarfannaa kee hordofi.',
    reviewRecentContent: 'Qabiyyee faarfannaa dhiheenya ilaali.',

    // Tables
    hymnTitle: 'Mata-duree Faarfannaa',
    noResults: 'Bu’aan hin argamne.',
    viewOnly: 'Ilaaluu qofa',
    proposedUpdate: 'Fooyya’iinsa dhiyaate',

    // Categories
    hymnCategories: 'Ramaddiiwwan Faarfannaa',
    organizeCategories: 'Faarfannoota ramaddii isaanii keessatti qindeessi.',
    addCategory: 'Ramaddii Dabali',
    newCategoryInformation: 'Odeeffannoo Ramaddii Haaraa',
    enterCategoryNames: 'Maqaa ramaddii afaanota lamaan keessatti galchi.',
    categoryNameOromo: 'Maqaa ramaddii — Afaan Oromoo',
    categoryNameAmharic: 'Maqaa ramaddii — Afaan Amaaraa',
    generatedImagePath: 'Daandii suuraa ofumaan uumame',
    enterOromoName: 'Daandii suuraa uumuuf maqaa Afaan Oromoo galchi',
    categoryImageHint:
      'Faayila suuraa walsimu booda gara Flutter assets galchi.',
    enterBothCategoryNames:
      'Maaloo maqaa Afaan Oromoo fi Afaan Amaaraa lamaan galchi.',
    saveCategory: 'Ramaddii Olkaa’i',

    // Hymn management
    addNewHymn: 'Faarfannaa Haaraa Dabali',
    hymnCollection: 'Walitti Qabama Faarfannaa',
    hymnInformation: 'Odeeffannoo Faarfannaa',
    editHymnInformation: 'Odeeffannoo Faarfannaa Gulaali',
    addHymnDescription: 'Qabiyyee faarfannaa walitti qabama keessatti dabali.',
    editHymnDescription: 'Odeeffannoo faarfannaa fooyyessiitii olkaa’i.',
    publishedEditDescription:
      'Fooyya’iinsi kee mirkaneessaaf ni dhiyaata. Hanga mirkanaa’utti faarfannaan maxxanfame hin jijjiiramu.',
    minorAdminDescription:
      'Hojii kee akka wixineetti olkaa’i yookaan mirkaneessaaf dhiyeessi.',
    manageBothLanguages: 'Faarfannoota afaanota lamaan bulchi.',
    manageLanguageHymns: 'Faarfannoota {language} bulchi.',
    hymnTitleRequired: 'Mata-duree faarfannaa *',
    enterHymnTitle: 'Mata-duree faarfannaa galchi',
    selectCategory: 'Ramaddii *',
    hymnLyrics: 'Jecha faarfannaa *',
    lyricsInstruction:
      'Afaan Amaaraa (Ge’ez) yookaan Afaan Oromoo (Qubee) tiin barreessi. Jechoota qindeessuuf meeshaalee gulaalaa fayyadami.',
    lyricsPlaceholder: 'Jechoota faarfannaa asitti barreessi...',
    copyrightInformation: 'Madda / Odeeffannoo mirga garagalchuu',
    sourcePlaceholder:
      'Madda yookaan odeeffannoo hayyama mirga garagalchuu galchi',
    permissionConfirmation:
      'Faarfannaa kana galchuu fi maxxansuuf mirga yookaan hayyama akka qabu nan mirkaneessa.',
    enterHymnTitleError: 'Maaloo mata-duree faarfannaa galchi.',
    selectCategoryError: 'Maaloo ramaddii filadhu.',
    enterLyricsError: 'Maaloo jechoota faarfannaa galchi.',
    copyrightRequired:
      'Galchuu yookaan maxxansuu dura madda fi mirkaneessi hayyama mirga garagalchuu barbaachisa.',
    saveDraft: 'Wixinee Olkaa’i',
    submitForApproval: 'Mirkaneessaaf Dhiyeessi',
    submitChangesForApproval: 'Fooyya’iinsa Mirkaneessaaf Dhiyeessi',
    saveChanges: 'Fooyya’iinsa Olkaa’i',
    publishHymn: 'Faarfannaa Maxxansi',

    // Status
    draft: 'Wixinee',
    pending: 'Mirkaneessa Eegaa Jira',
    published: 'Maxxanfame',

    // Approvals
    pendingSubmissions: 'Faarfannoota Mirkaneessa Eegaa Jiran',
    reviewSubmissions:
      'Faarfannoota haaraa fi fooyya’iinsa Bulchitoota Gargaaraa irraa dhiyaatan qoradhu.',
    noPendingSubmissions: 'Faarfannaan mirkaneessa eeggatu hin jiru.',
    submittedBy: 'Kan dhiyeesse',
    notProvided: 'Hin kennamne',
    proposedChange: 'Fooyya’iinsa dhiyaate:',
    originalRemainsPublished:
      'Gaaffiin kun faarfannaa maxxanfame irratti fooyya’iinsa dhiyeessa. Hanga mirkanaa’utti inni duraanii maxxanfamee tura.',
    reject: 'Didee',
    approvePublish: 'Mirkaneessi fi Maxxansi',

    // Placeholder pages
    reviewSubmissionsDescription:
      'Faarfannoota fi fooyya’iinsa Bulchitoota Gargaaraa irraa dhiyaatan qoradhu.',
    userManagementDescription:
      'Herrega bulchitootaa uumi, gahee ramadi, akkasumas hayyama bulchi.',
    archivedHymnsDescription:
      'Faarfannoota kuufaman ilaali fi deebisii hojii irra oolchi.',
    auditLogsDescription:
      'Gochaawwan bulchiinsaa fi taateewwan nageenyaa barbaachisoo ilaali.',
    notificationsDescription:
      'Beeksisawwan daashboordii fi odeeffannoo haaraa ilaali.',
    settingsDescription: 'Qindaa’ina herrega bulchaa kee bulchi.',
    featureComingLater: 'Kutaan kun sadarkaa itti aanu keessatti ni hojjatama.',
    accountInformation: 'Odeeffannoo Herregaa',
    loggedInAs: 'Seenteetta:',
    interfaceLanguage: 'Afaan Itti Fayyadamaa',
    interfaceLanguageDescription:
      'Afaan paanaalii bulchiinsaa keessatti itti fayyadamamu to’ata.',
    theme: 'Bifa',
    light: 'Ifaa',
    dark: 'Dukkana',
    notificationPreferences: 'Filannoo Beeksisaa',
    notificationPreferencesDescription:
      'Beeksisawwan fudhachuu barbaaddu filadhu.',
    emailNotificationsDescription:
      'Beeksisa imeelii waa’ee sakatta’iinsa fi raggaasisa galmee faarfannaa',
    pushNotificationsDescription:
      'Beeksisa appii keessaa waa’ee jijjiirama qabiyyee',
    loadingSettings: 'Qindaa’inni kee sarvarii irraa fe’amaa jira...',
    settingsLoadError: 'Qindaa’ina sarvarii irraa fe’uun hin danda’amne.',
    settingsSaveError: 'Qindaa’ina olkaa’uun hin danda’amne.',
    settingsSaved: 'Qindaa’inni milkaa’inaan sarvarii irratti olkaa’ameera.',
    lastSaved: 'Yeroo dhumaaf kan olkaa’ame',
    saving: 'Olkaa’aa jira...',
    saveSettings: 'Qindaa’ina Olkaa’i',
    oneUnreadNotification: 'Beeksisa tokko hin dubbifamne qabda.',
    multipleUnreadNotifications: 'Beeksisawwan {count} hin dubbifamne qabda.',
    noUnreadNotificationsSummary:
      'Hunda dubbisteetta! Beeksisni hin dubbifamne hin jiru.',
    showAllNotifications: 'Hunda Agarsiisi',
    showUnreadOnly: 'Warra Hin Dubbifamne Qofa Agarsiisi',
    markAllAsRead: 'Hunda Dubbifame Jedhi',
    loadingNotifications: 'Beeksisawwan sarvarii irraa fe’amaa jiru...',
    noUnreadNotifications: 'Beeksisni hin dubbifamne hin jiru.',
    noNotificationsFound: 'Beeksisni hin argamne.',
    newNotification: 'Haaraa',
    markAsRead: 'Dubbifame Jedhi',
    notificationsLoadError:
      'Beeksisawwan sarvarii irraa fe’uun hin danda’amne.',
    markNotificationReadError:
      'Beeksisa dubbifame jechuun mallatteessuun hin danda’amne.',
    markAllNotificationsReadError:
      'Beeksisawwan hunda dubbifaman jechuun mallatteessuun hin danda’amne.',
    duplicateLyricsError:
      'Jechoonni faarfannaa kun afaan filatame keessatti duraan jiru.',
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

export function translate(
  language: InterfaceLanguage,
  key: TranslationKey,
  values?: Record<string, string>,
): string {
  let result: string = translations[language][key] ?? translations.en[key];

  if (values) {
    Object.entries(values).forEach(([placeholder, value]) => {
      result = result.replaceAll(`{${placeholder}}`, value);
    });
  }

  return result;
}
