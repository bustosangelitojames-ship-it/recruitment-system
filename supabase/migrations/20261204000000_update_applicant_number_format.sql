-- Generate public application reference numbers in OAN-2027-XXXX format.
CREATE TABLE IF NOT EXISTS public.applicant_counter (
    year INT PRIMARY KEY,
    last_val INT NOT NULL DEFAULT 0
);

CREATE OR REPLACE FUNCTION public.generate_applicant_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    recruitment_year INT := 2027;
    next_num INT;
BEGIN
    INSERT INTO public.applicant_counter (year, last_val)
    VALUES (recruitment_year, 1)
    ON CONFLICT (year)
    DO UPDATE SET last_val = public.applicant_counter.last_val + 1
    RETURNING last_val INTO next_num;

    RETURN 'OAN-' || recruitment_year::TEXT || '-' || LPAD(next_num::TEXT, 4, '0');
END;
$$;
