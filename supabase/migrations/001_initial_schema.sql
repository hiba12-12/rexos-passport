BEGIN;

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY
        REFERENCES auth.users(id),

    full_name TEXT NOT NULL,

    phone TEXT UNIQUE,

    role TEXT NOT NULL DEFAULT 'customer'
        CHECK (role IN (
            'customer',
            'cashier',
            'admin'
        )),

    member_code UUID NOT NULL UNIQUE
        DEFAULT gen_random_uuid(),

    is_active BOOLEAN NOT NULL DEFAULT true,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.restaurant_settings (
    id INTEGER PRIMARY KEY DEFAULT 1
        CHECK (id = 1),

    required_stamps INTEGER NOT NULL DEFAULT 10
        CHECK (required_stamps > 0),

    minimum_bill NUMERIC(10,2) NOT NULL DEFAULT 100
        CHECK (minimum_bill > 0),

    currency TEXT NOT NULL DEFAULT 'ILS'
        CHECK (currency = 'ILS'),

    program_active BOOLEAN NOT NULL DEFAULT true,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.restaurant_settings (
    id,
    required_stamps,
    minimum_bill
)
VALUES (1, 10, 100);

CREATE TABLE public.loyalty_cycles (
    id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),

    customer_id UUID NOT NULL
        REFERENCES public.profiles(id),

    cycle_number INTEGER NOT NULL DEFAULT 1
        CHECK (cycle_number > 0),

    required_stamps INTEGER NOT NULL DEFAULT 10
        CHECK (required_stamps > 0),

    status TEXT NOT NULL DEFAULT 'collecting'
        CHECK (status IN (
            'collecting',
            'available',
            'revealed',
            'redeemed'
        )),

    started_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    completed_at TIMESTAMPTZ,

    redeemed_at TIMESTAMPTZ,

    UNIQUE (customer_id, cycle_number),

    UNIQUE (id, customer_id)
);

CREATE UNIQUE INDEX one_open_cycle_per_customer
ON public.loyalty_cycles (customer_id)
WHERE status IN (
    'collecting',
    'available',
    'revealed'
);

CREATE TABLE public.stamps (
    id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),

    customer_id UUID NOT NULL
        REFERENCES public.profiles(id),

    cycle_id UUID NOT NULL,

    cashier_id UUID NOT NULL
        REFERENCES public.profiles(id),

    invoice_number TEXT NOT NULL UNIQUE
        CHECK (invoice_number = btrim(invoice_number)
            AND invoice_number <> ''),

    bill_amount NUMERIC(10,2) NOT NULL
        CHECK (bill_amount > 0),

    minimum_bill_at_issue NUMERIC(10,2) NOT NULL
        CHECK (minimum_bill_at_issue > 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    FOREIGN KEY (cycle_id, customer_id)
        REFERENCES public.loyalty_cycles(id, customer_id),

    CHECK (bill_amount >= minimum_bill_at_issue)
);

CREATE INDEX stamps_customer_idx
ON public.stamps(customer_id);

CREATE INDEX stamps_cycle_idx
ON public.stamps(cycle_id);

CREATE TABLE public.rewards (
    id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),

    name_en TEXT NOT NULL
        CHECK (btrim(name_en) <> ''),

    name_ar TEXT NOT NULL
        CHECK (btrim(name_ar) <> ''),

    description_en TEXT NOT NULL,

    description_ar TEXT NOT NULL,

    default_enabled BOOLEAN NOT NULL DEFAULT true,

    deleted_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.reward_assignments (
    customer_id UUID NOT NULL
        REFERENCES public.profiles(id),

    reward_id UUID NOT NULL
        REFERENCES public.rewards(id),

    assigned_by UUID NOT NULL
        REFERENCES public.profiles(id),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    PRIMARY KEY (customer_id, reward_id)
);

CREATE TABLE public.mystery_sessions (
    id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),

    cycle_id UUID NOT NULL UNIQUE
        REFERENCES public.loyalty_cycles(id),

    source TEXT NOT NULL
        CHECK (source IN (
            'default',
            'personalized'
        )),

    status TEXT NOT NULL DEFAULT 'available'
        CHECK (status IN (
            'available',
            'revealed',
            'redeemed'
        )),

    selected_card_id UUID,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    revealed_at TIMESTAMPTZ,

    redeemed_at TIMESTAMPTZ,

    CHECK (
        (status = 'available' AND selected_card_id IS NULL)
        OR
        (status IN ('revealed', 'redeemed')
            AND selected_card_id IS NOT NULL)
    )
);

CREATE TABLE public.mystery_cards (
    id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),

    session_id UUID NOT NULL
        REFERENCES public.mystery_sessions(id),

    reward_id UUID NOT NULL
        REFERENCES public.rewards(id),

    card_position INTEGER NOT NULL
        CHECK (card_position BETWEEN 1 AND 4),

    reward_name_en TEXT NOT NULL,

    reward_name_ar TEXT NOT NULL,

    reward_description_en TEXT NOT NULL,

    reward_description_ar TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    UNIQUE (session_id, card_position),

    UNIQUE (session_id, reward_id),

    UNIQUE (session_id, id)
);

ALTER TABLE public.mystery_sessions
ADD CONSTRAINT mystery_sessions_selected_card_fk
FOREIGN KEY (id, selected_card_id)
REFERENCES public.mystery_cards(session_id, id);

CREATE TABLE public.reward_redemptions (
    id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),

    session_id UUID NOT NULL UNIQUE,

    card_id UUID NOT NULL,

    cashier_id UUID NOT NULL
        REFERENCES public.profiles(id),

    redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    FOREIGN KEY (session_id, card_id)
        REFERENCES public.mystery_cards(session_id, id)
);

ALTER TABLE public.profiles
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.restaurant_settings
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.loyalty_cycles
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.stamps
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.rewards
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.reward_assignments
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.mystery_sessions
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.mystery_cards
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.reward_redemptions
ENABLE ROW LEVEL SECURITY;


REVOKE ALL ON TABLE
    public.profiles,
    public.restaurant_settings,
    public.loyalty_cycles,
    public.stamps,
    public.rewards,
    public.reward_assignments,
    public.mystery_sessions,
    public.mystery_cards,
    public.reward_redemptions
FROM PUBLIC, anon, authenticated;

INSERT INTO public.rewards (
    name_en,
    name_ar,
    description_en,
    description_ar,
    default_enabled
)
VALUES
(
    'Free Dessert',
    'حلوى مجانية',
    'Enjoy a complimentary dessert.',
    'استمتع بحلوى مجانية من ريكسوس.',
    true
),
(
    'Free Meal',
    'وجبة مجانية',
    'Enjoy a complimentary meal.',
    'استمتع بوجبة مجانية من ريكسوس.',
    true
),
(
    '20% Discount',
    'خصم 20%',
    'Get 20% off your next bill.',
    'احصل على خصم 20% على فاتورتك القادمة.',
    true
),
(
    'Free Coffee',
    'قهوة مجانية',
    'Enjoy a complimentary coffee.',
    'استمتع بكوب قهوة مجاني.',
    true
);

COMMIT;

