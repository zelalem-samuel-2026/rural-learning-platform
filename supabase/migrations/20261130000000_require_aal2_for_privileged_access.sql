CREATE POLICY "lerna_mfa_aal2_grades"
ON public.grades
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  NOT (
    (SELECT public.is_admin())
    OR (SELECT public.is_teacher())
  )
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
)
WITH CHECK (
  NOT (
    (SELECT public.is_admin())
    OR (SELECT public.is_teacher())
  )
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
);

CREATE POLICY "lerna_mfa_aal2_subjects"
ON public.subjects
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  NOT (
    (SELECT public.is_admin())
    OR (SELECT public.is_teacher())
  )
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
)
WITH CHECK (
  NOT (
    (SELECT public.is_admin())
    OR (SELECT public.is_teacher())
  )
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
);

CREATE POLICY "lerna_mfa_aal2_grade_subjects"
ON public.grade_subjects
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  NOT (
    (SELECT public.is_admin())
    OR (SELECT public.is_teacher())
  )
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
)
WITH CHECK (
  NOT (
    (SELECT public.is_admin())
    OR (SELECT public.is_teacher())
  )
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
);

CREATE POLICY "lerna_mfa_aal2_chapters"
ON public.chapters
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  NOT (
    (SELECT public.is_admin())
    OR (SELECT public.is_teacher())
  )
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
)
WITH CHECK (
  NOT (
    (SELECT public.is_admin())
    OR (SELECT public.is_teacher())
  )
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
);

CREATE POLICY "lerna_mfa_aal2_lessons"
ON public.lessons
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  NOT (
    (SELECT public.is_admin())
    OR (SELECT public.is_teacher())
  )
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
)
WITH CHECK (
  NOT (
    (SELECT public.is_admin())
    OR (SELECT public.is_teacher())
  )
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
);

CREATE POLICY "lerna_mfa_aal2_quiz_questions"
ON public.quiz_questions
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  NOT (
    (SELECT public.is_admin())
    OR (SELECT public.is_teacher())
  )
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
)
WITH CHECK (
  NOT (
    (SELECT public.is_admin())
    OR (SELECT public.is_teacher())
  )
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
);

CREATE POLICY "lerna_mfa_aal2_practice_exams"
ON public.practice_exams
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  NOT (
    (SELECT public.is_admin())
    OR (SELECT public.is_teacher())
  )
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
)
WITH CHECK (
  NOT (
    (SELECT public.is_admin())
    OR (SELECT public.is_teacher())
  )
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
);

CREATE POLICY "lerna_mfa_aal2_practice_exam_questions"
ON public.practice_exam_questions
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (
  NOT (
    (SELECT public.is_admin())
    OR (SELECT public.is_teacher())
  )
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
)
WITH CHECK (
  NOT (
    (SELECT public.is_admin())
    OR (SELECT public.is_teacher())
  )
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
);

CREATE POLICY "lerna_mfa_user_roles_select"
ON public.user_roles
AS RESTRICTIVE
FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR (SELECT auth.jwt() ->> 'aal') = 'aal2'
);

CREATE POLICY "lerna_mfa_user_roles_insert"
ON public.user_roles
AS RESTRICTIVE
FOR INSERT
TO authenticated
WITH CHECK (
  (SELECT auth.jwt() ->> 'aal') = 'aal2'
);

CREATE POLICY "lerna_mfa_user_roles_update"
ON public.user_roles
AS RESTRICTIVE
FOR UPDATE
TO authenticated
USING (
  (SELECT auth.jwt() ->> 'aal') = 'aal2'
)
WITH CHECK (
  (SELECT auth.jwt() ->> 'aal') = 'aal2'
);

CREATE POLICY "lerna_mfa_user_roles_delete"
ON public.user_roles
AS RESTRICTIVE
FOR DELETE
TO authenticated
USING (
  (SELECT auth.jwt() ->> 'aal') = 'aal2'
);
