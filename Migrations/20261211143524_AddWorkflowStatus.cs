using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EDAP.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkflowStatus : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "WorkflowStatuses",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    AnalysisProfileId = table.Column<int>(type: "int", nullable: false),
                    StatusName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Position = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkflowStatuses", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WorkflowStatuses_AnalysisProfiles_AnalysisProfileId",
                        column: x => x.AnalysisProfileId,
                        principalTable: "AnalysisProfiles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_WorkflowStatuses_AnalysisProfileId_Position",
                table: "WorkflowStatuses",
                columns: new[] { "AnalysisProfileId", "Position" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkflowStatuses_AnalysisProfileId_StatusName",
                table: "WorkflowStatuses",
                columns: new[] { "AnalysisProfileId", "StatusName" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WorkflowStatuses");
        }
    }
}
